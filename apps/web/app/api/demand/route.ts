import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { demandSchema } from '@/lib/validation';
import { geocode } from '@/lib/providers/mapbox';
import { recomputeMatchesForListing } from '@/lib/matching';
import { writeAudit } from '@/lib/audit';

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { data: membership } = await supabase
      .from('organization_members')
      .select('organization_id,role')
      .eq('user_id', user.id)
      .limit(1)
      .single();
    if (!membership) return NextResponse.json({ error: 'Create an organization workspace first.' }, { status: 409 });
    if (!['owner', 'admin', 'buyer', 'operator', 'enterprise_member'].includes(membership.role)) {
      return NextResponse.json({ error: 'Your organization role cannot create demand profiles.' }, { status: 403 });
    }

    const parsed = demandSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid demand' }, { status: 400 });
    const d = parsed.data;

    let lat = d.latitude;
    let lng = d.longitude;
    let label = d.locationLabel;
    if (lat == null || lng == null) {
      const geo = await geocode(label);
      if (geo) {
        lat = geo.latitude;
        lng = geo.longitude;
        label = geo.label;
      }
    }

    const admin = createAdminClient();
    const { data: demand, error } = await admin.from('demand_profiles').insert({
      organization_id: membership.organization_id,
      title: d.title,
      kind: d.kind,
      category: d.category,
      min_quantity: d.minQuantity,
      max_quantity: d.maxQuantity,
      unit: d.unit,
      min_price: d.minPrice ?? null,
      max_price: d.maxPrice ?? null,
      currency: d.currency,
      location_label: label,
      latitude: lat ?? null,
      longitude: lng ?? null,
      radius_km: d.radiusKm,
      requirements: { notes: d.requirements },
      created_by: user.id
    }).select('*').single();
    if (error) throw error;

    await writeAudit({
      actorUserId: user.id,
      organizationId: membership.organization_id,
      action: 'demand.created',
      objectType: 'demand',
      objectId: demand.id,
      eventData: { category: d.category }
    });

    const { data: listings } = await admin
      .from('resource_listings')
      .select('id')
      .in('status', ['active', 'matched'])
      .neq('organization_id', membership.organization_id)
      .limit(200);
    for (const listing of listings || []) await recomputeMatchesForListing(listing.id);

    return NextResponse.json({ ok: true, data: demand });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not create demand' }, { status: 500 });
  }
}
