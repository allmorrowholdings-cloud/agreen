import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireApiStaff, apiError } from '@/lib/api-auth';
import { adminOrganizationSchema } from '@/lib/validation';
import { createAdminClient } from '@/lib/supabase/admin';
import { writeAudit } from '@/lib/audit';
import { notifyUser } from '@/lib/notify';
import { canPlatform } from '@/lib/platform-access';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const ctx = await requireApiStaff(['admin', 'operator', 'finance']);
    if (!canPlatform(ctx.profile, 'verification')) {
      return NextResponse.json({ error: 'Verification access required.' }, { status: 403 });
    }

    let input: unknown;
    try {
      input = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON request.' }, { status: 400 });
    }

    const parsed = adminOrganizationSchema.safeParse(input);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid verification action.' },
        { status: 400 }
      );
    }

    const { organizationId, verificationStatus } = parsed.data;
    const admin = createAdminClient();

    const { data: existing, error: lookupError } = await admin
      .from('organizations')
      .select('id,name,verification_status')
      .eq('id', organizationId)
      .maybeSingle();

    if (lookupError) throw lookupError;
    if (!existing) {
      return NextResponse.json({ error: 'Organization was not found.' }, { status: 404 });
    }

    if(existing.verification_status===verificationStatus){
      return NextResponse.json({
        ok:true,
        unchanged:true,
        status:verificationStatus,
        organizationId
      });
    }

    const { data: org, error: updateError } = await admin
      .from('organizations')
      .update({ verification_status: verificationStatus, updated_at: new Date().toISOString() })
      .eq('id', organizationId)
      .select('id,name,verification_status')
      .single();

    if (updateError) throw updateError;
    if (!org || org.verification_status !== verificationStatus) {
      return NextResponse.json({ error: 'Verification status did not persist.' }, { status: 409 });
    }

    const { data: members, error: membersError } = await admin
      .from('organization_members')
      .select('user_id')
      .eq('organization_id', organizationId);
    if (membersError) console.error('[admin verification] member lookup failed', membersError);

    const human = verificationStatus.replaceAll('_', ' ');
    await Promise.allSettled(
      (members || []).map((member: any) =>
        notifyUser(
          member.user_id,
          `Organization verification ${human}`,
          `${org.name} is now ${human}. ${
            verificationStatus === 'verified'
              ? 'Your organization is verified. Marketplace visibility and verified organization features are now available.'
              : verificationStatus === 'rejected'
                ? 'Open Organization settings, review your information and contact aGreen support if you need help.'
                : verificationStatus === 'suspended'
                  ? 'Your organization has been suspended. Contact aGreen support for assistance.'
                  : 'aGreen Operations will continue the review process.'
          }`,
          { organization_id: organizationId, verification_status: verificationStatus }
        )
      )
    );

    try {
      await writeAudit({
        actorUserId: ctx.user.id,
        organizationId,
        action: `organization.${verificationStatus}`,
        objectType: 'organization',
        objectId: organizationId
      });
    } catch (auditError) {
      console.error('[admin verification] audit write failed', auditError);
    }

    revalidatePath('/admin');
    revalidatePath('/dashboard');
    revalidatePath('/organization');
    revalidatePath('/marketplace');

    return NextResponse.json({ ok: true, status: org.verification_status, organizationId: org.id });
  } catch (e) {
    console.error('[admin verification] update failed', e);
    const result = apiError(e, 'Could not update organization');
    return NextResponse.json({ error: result.message }, { status: result.status });
  }
}
