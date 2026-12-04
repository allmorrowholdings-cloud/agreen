import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { offerSchema } from '@/lib/validation';
import { notifyUser } from '@/lib/notify';
import { writeAudit } from '@/lib/audit';

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });

    const parsed = offerSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid offer' }, { status: 400 });
    const d = parsed.data;

    const { data: membership } = await supabase
      .from('organization_members')
      .select('organization_id,role,organization:organizations(verification_status)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true })
      .limit(1)
      .single();
    if (!membership) return NextResponse.json({ error: 'Create an organization workspace first.' }, { status: 409 });
    if (!['owner', 'admin', 'buyer', 'operator', 'enterprise_member'].includes(membership.role)) {
      return NextResponse.json({ error: 'Your organization role cannot make commercial offers.' }, { status: 403 });
    }
    if ((membership as any).organization?.verification_status !== 'verified') {
      return NextResponse.json({ error: 'Your organization must be verified before making commercial offers.' }, { status: 403 });
    }

    const { data: listing } = await supabase.from('resource_listings').select('*').eq('id', d.listingId).single();
    if (!listing) return NextResponse.json({ error: 'Listing not found.' }, { status: 404 });
    if (!['active', 'matched'].includes(listing.status)) return NextResponse.json({ error: 'This listing is not accepting offers.' }, { status: 409 });
    if (listing.expires_at && Date.parse(listing.expires_at) <= Date.now()) {
      return NextResponse.json({ error: 'This listing has expired.' }, { status: 409 });
    }
    if (listing.organization_id === membership.organization_id) return NextResponse.json({ error: 'You cannot make an offer on your own listing.' }, { status: 400 });
    if (d.quantity > Number(listing.quantity)) return NextResponse.json({ error: 'Offer quantity exceeds available quantity.' }, { status: 400 });

    const total = d.quantity * d.unitPrice;
    const admin = createAdminClient();
    const { data: offer, error } = await admin.from('offers').insert({
      listing_id: listing.id,
      buyer_org_id: membership.organization_id,
      supplier_org_id: listing.organization_id,
      quantity: d.quantity,
      unit: listing.unit,
      unit_price: d.unitPrice,
      total,
      currency: listing.currency,
      pickup_terms: d.pickupTerms || null,
      note: d.note || null,
      expires_at: new Date(Date.now() + d.expiresInHours * 3600000).toISOString(),
      created_by: user.id
    }).select('*').single();
    if (error) throw error;

    const { data: supplierMembers } = await admin.from('organization_members').select('user_id').eq('organization_id', listing.organization_id);
    for (const member of supplierMembers || []) {
      await notifyUser(member.user_id, 'New offer received', `${listing.title}: ${d.quantity} ${listing.unit} at ${listing.currency} ${d.unitPrice} per ${listing.unit}.`, { offer_id: offer.id, listing_id: listing.id, href: `/orders/offers/${offer.id}`, action_label: 'Review offer' });
    }
    await writeAudit({ actorUserId: user.id, organizationId: membership.organization_id, action: 'offer.created', objectType: 'offer', objectId: offer.id, eventData: { listing_id: listing.id, total } });
    return NextResponse.json({ ok: true, data: offer });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Offer failed' }, { status: 500 });
  }
}
