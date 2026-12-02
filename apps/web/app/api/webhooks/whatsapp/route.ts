import { publicEnv } from '@/lib/env';
import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { validWhatsAppSignature, sendWhatsApp } from '@/lib/providers/whatsapp';
import { normalizePhone, timingSafeTextEqual } from '@/lib/security';
import { parseInboundListing } from '@/lib/inbound-listing';
import { geocode } from '@/lib/providers/mapbox';
import { writeAudit } from '@/lib/audit';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get('hub.mode');
  const token = url.searchParams.get('hub.verify_token');
  const challenge = url.searchParams.get('hub.challenge');
  const expected = process.env.WHATSAPP_VERIFY_TOKEN;
  if (mode === 'subscribe' && expected && timingSafeTextEqual(token, expected) && challenge) {
    return new NextResponse(challenge, { status: 200, headers: { 'content-type': 'text/plain' } });
  }
  return new NextResponse('Forbidden', { status: 403 });
}

export async function POST(request: Request) {
  const raw = await request.text();
  if (!validWhatsAppSignature(raw, request.headers.get('x-hub-signature-256'))) {
    return new NextResponse('Invalid signature', { status: 401 });
  }

  let payload: any;
  try { payload = JSON.parse(raw); }
  catch { return new NextResponse('Invalid JSON', { status: 400 }); }

  const admin = createAdminClient();
  const appUrl = publicEnv.appUrl;
  const messages: any[] = [];
  for (const entry of payload?.entry || []) {
    for (const change of entry?.changes || []) {
      for (const message of change?.value?.messages || []) messages.push(message);
    }
  }

  for (const message of messages) {
    const providerMessageId = String(message?.id || '');
    const senderId = normalizePhone(message?.from);
    if (!providerMessageId || !senderId) continue;

    const body = message?.type === 'text' ? String(message?.text?.body || '').trim() : '';
    const { data: existing } = await admin.from('inbound_messages').select('id').eq('provider_message_id', providerMessageId).maybeSingle();
    if (existing) continue;

    let profile: any = null;
    let membership: any = null;
    const { data: matchedProfile } = await admin.from('profiles').select('id,full_name,phone_e164').eq('phone_e164', senderId).maybeSingle();
    profile = matchedProfile;
    if (profile) {
      const { data: matchedMembership } = await admin.from('organization_members').select('organization_id,role,organization:organizations(id,name,verification_status)').eq('user_id', profile.id).order('created_at', { ascending: true }).limit(1).maybeSingle();
      membership = matchedMembership;
    }

    const parsed = body ? parseInboundListing(body) : null;
    const { data: inbound, error: inboundError } = await admin.from('inbound_messages').insert({
      provider: 'whatsapp', provider_message_id: providerMessageId, sender_id: senderId,
      profile_id: profile?.id || null, organization_id: membership?.organization_id || null,
      message_type: String(message?.type || 'unknown'), body: body || null,
      extracted_data: parsed || {}, status: profile && membership ? 'received' : 'unlinked', raw_payload: message
    }).select('id').single();
    if (inboundError) continue;

    try {
      if (!profile || !membership) {
        await sendWhatsApp(senderId, `aGreen received your message, but this WhatsApp number is not linked to a workspace. Sign in at ${appUrl}/settings and save this number before sending a listing.`);
        continue;
      }
      if (message?.type !== 'text' || !body) {
        await admin.from('inbound_messages').update({ status: 'ignored', processed_at: new Date().toISOString() }).eq('id', inbound.id);
        await sendWhatsApp(senderId, 'aGreen listing intake currently accepts text messages. Example: “50 crates tomatoes, Techiman, harvested today”.');
        continue;
      }
      if (!parsed || !parsed.quantity || !parsed.unit || !parsed.title || !parsed.locationLabel) {
        await admin.from('inbound_messages').update({ status: 'needs_details', processed_at: new Date().toISOString() }).eq('id', inbound.id);
        await sendWhatsApp(senderId, 'I need quantity, unit, resource and location. Example: “50 crates tomatoes, Techiman, harvested today”. I will save a draft for you once those details are present.');
        continue;
      }

      const geo = await geocode(parsed.locationLabel);
      const { data: listing, error: listingError } = await admin.from('resource_listings').insert({
        organization_id: membership.organization_id,
        kind: parsed.kind,
        status: 'draft',
        title: parsed.title,
        category: parsed.category,
        quantity: parsed.quantity,
        unit: parsed.unit,
        condition_grade: 'unknown',
        condition_notes: `Created from WhatsApp intake. Original message: ${body}`,
        harvested_at: parsed.harvestedAt,
        available_at: new Date().toISOString(),
        expires_at: parsed.expiresAt,
        asking_price: parsed.askingPrice,
        negotiable: true,
        currency: 'GHS',
        location_label: geo?.label || parsed.locationLabel,
        latitude: geo?.latitude || null,
        longitude: geo?.longitude || null,
        contamination_status: parsed.kind === 'exchange' ? 'needs_review' : 'none_known',
        recurring_frequency: 'one_time',
        metadata: { source: 'whatsapp', inbound_message_id: inbound.id, parse_confidence: parsed.confidence },
        created_by: profile.id
      }).select('id,title,quantity,unit').single();
      if (listingError) throw listingError;

      await admin.from('inbound_messages').update({ status: 'draft_created', listing_id: listing.id, processed_at: new Date().toISOString() }).eq('id', inbound.id);
      await writeAudit({ actorUserId: profile.id, organizationId: membership.organization_id, action: 'listing.whatsapp_draft_created', objectType: 'listing', objectId: listing.id, eventData: { provider_message_id: providerMessageId } });
      await sendWhatsApp(senderId, `Draft saved: ${listing.title} · ${listing.quantity} ${listing.unit}. Review the details and publish here: ${appUrl}/listings/${listing.id}`);
    } catch (error) {
      await admin.from('inbound_messages').update({ status: 'failed', error_text: error instanceof Error ? error.message : 'Processing failed', processed_at: new Date().toISOString() }).eq('id', inbound.id);
    }
  }

  return NextResponse.json({ ok: true });
}
