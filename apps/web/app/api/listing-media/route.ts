import { NextResponse } from 'next/server';
import { requireApiUser, ApiAuthError } from '@/lib/api-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { writeAudit } from '@/lib/audit';

export const runtime = 'nodejs';

const allowed = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp']
]);

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  let uploadedPath = '';
  try {
    const { user } = await requireApiUser();
    const form = await request.formData();
    const listingId = String(form.get('listingId') || '').trim();
    const file = form.get('file');

    if (!listingId) return fail('Listing ID is required.', 400);
    if (!(file instanceof File) || file.size <= 0) return fail('Choose a photo to upload.', 400);

    const ext = allowed.get(file.type);
    if (!ext) return fail('Use a JPG, PNG or WEBP image.', 415);

    const maxMb = Math.max(1, Number(process.env.MAX_UPLOAD_MB || 6));
    if (!Number.isFinite(file.size) || file.size > maxMb * 1024 * 1024) {
      return fail(`Image must be ${maxMb} MB or smaller.`, 413);
    }

    const admin = createAdminClient();
    const { data: membership, error: membershipError } = await admin
      .from('organization_members')
      .select('organization_id,role')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle();

    if (membershipError) throw membershipError;
    if (!membership) return fail('Organization workspace required.', 409);
    if (membership.role === 'finance') {
      return fail('Finance-only members cannot upload listing media.', 403);
    }

    const { data: listing, error: listingError } = await admin
      .from('resource_listings')
      .select('id,organization_id')
      .eq('id', listingId)
      .eq('organization_id', membership.organization_id)
      .maybeSingle();

    if (listingError) throw listingError;
    if (!listing) return fail('Listing not found in your organization workspace.', 404);

    const { count, error: countError } = await admin
      .from('listing_media')
      .select('*', { count: 'exact', head: true })
      .eq('listing_id', listingId);

    if (countError) throw countError;
    if ((count || 0) >= 5) return fail('This listing already has the maximum of 5 photos.', 409);

    uploadedPath = `${membership.organization_id}/${listingId}/${crypto.randomUUID()}.${ext}`;
    const fileBuffer = new Uint8Array(await file.arrayBuffer());
    const { error: uploadError } = await admin.storage
      .from('listing-media')
      .upload(uploadedPath, fileBuffer, {
        contentType: file.type,
        cacheControl: '3600',
        upsert: false
      });

    if (uploadError) throw new Error(`Storage upload failed: ${uploadError.message}`);

    const { data: publicData } = admin.storage.from('listing-media').getPublicUrl(uploadedPath);
    const { data: media, error: mediaError } = await admin
      .from('listing_media')
      .insert({
        listing_id: listingId,
        storage_path: uploadedPath,
        public_url: publicData.publicUrl,
        sort_order: count || 0
      })
      .select('*')
      .single();

    if (mediaError) {
      await admin.storage.from('listing-media').remove([uploadedPath]).catch(() => undefined);
      uploadedPath = '';
      throw mediaError;
    }

    await writeAudit({
      actorUserId: user.id,
      organizationId: membership.organization_id,
      action: 'listing.media_added',
      objectType: 'listing',
      objectId: listingId,
      eventData: { path: uploadedPath, mimeType: file.type, size: file.size }
    });

    return NextResponse.json({ ok: true, data: media });
  } catch (error) {
    const status = error instanceof ApiAuthError ? error.status : 500;
    const message = error instanceof Error ? error.message : 'Could not upload listing photo.';
    console.error('[listing photo upload]', { uploadedPath, error });
    return fail(message, status);
  }
}
