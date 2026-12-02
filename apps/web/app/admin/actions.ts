'use server';

import { revalidatePath } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/admin';
import { requirePlatformStaff } from '@/lib/workspace';
import { canPlatform } from '@/lib/platform-access';
import { adminOrganizationSchema } from '@/lib/validation';
import { writeAudit } from '@/lib/audit';
import { notifyUser } from '@/lib/notify';

export type VerificationActionResult = { ok: true; status: string } | { ok: false; error: string };

export async function updateOrganizationVerification(input: unknown): Promise<VerificationActionResult> {
  try {
    const ctx = await requirePlatformStaff();
    if (!canPlatform(ctx.profile, 'verification')) return { ok: false, error: 'Verification access required.' };

    const parsed = adminOrganizationSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message || 'Invalid verification action.' };

    const { organizationId, verificationStatus } = parsed.data;
    const admin = createAdminClient();
    const { data: existing, error: lookupError } = await admin.from('organizations').select('id,name,verification_status').eq('id', organizationId).maybeSingle();
    if (lookupError) throw lookupError;
    if (!existing) return { ok: false, error: 'Organization was not found.' };

    const { data: org, error: updateError } = await admin
      .from('organizations')
      .update({ verification_status: verificationStatus, updated_at: new Date().toISOString() })
      .eq('id', organizationId)
      .select('id,name,verification_status')
      .single();
    if (updateError) throw updateError;
    if (!org || org.verification_status !== verificationStatus) return { ok: false, error: 'Verification status did not persist.' };

    const { data: members } = await admin.from('organization_members').select('user_id').eq('organization_id', organizationId);
    const human = verificationStatus.replaceAll('_', ' ');
    await Promise.allSettled((members || []).map((member: { user_id: string }) => notifyUser(
      member.user_id,
      `Organization verification ${human}`,
      `${org.name} is now ${human}. ${verificationStatus === 'verified' ? 'Your organization is verified. Marketplace visibility and verified organization features are now available.' : 'aGreen Operations will continue the review process.'}`,
      { organization_id: organizationId, verification_status: verificationStatus }
    )));

    await writeAudit({ actorUserId: ctx.user.id, organizationId, action: `organization.${verificationStatus}`, objectType: 'organization', objectId: organizationId });
    revalidatePath('/admin');
    revalidatePath('/dashboard');
    revalidatePath('/organization');
    revalidatePath('/marketplace');
    return { ok: true, status: org.verification_status };
  } catch (error) {
    console.error('[admin verification server action]', error);
    return { ok: false, error: error instanceof Error ? error.message : 'Could not update organization.' };
  }
}
