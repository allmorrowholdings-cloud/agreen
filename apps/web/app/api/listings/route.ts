import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { listingSchema } from '@/lib/validation';
import { geocode } from '@/lib/providers/mapbox';
import { recomputeMatchesForListing } from '@/lib/matching';
import { writeAudit } from '@/lib/audit';

function toIso(value: unknown) {
  if (!value || String(value).trim() === '') return null;
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { data: membership } = await supabase
      .from('organization_members')
      .select('organization_id,role')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true })
      .limit(1)
      .single();
    if (!membership) return NextResponse.json({ error: 'Create an organization workspace first.' }, { status: 409 });
    if (membership.role === 'finance') {
      return NextResponse.json({ error: 'Finance-only members cannot publish supply listings. Ask an organization owner or admin to update your member role if you also manage supply.' }, { status: 403 });
    }

    const parsed = listingSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid listing' }, { status: 400 });
    const d = parsed.data;

    let latitude = d.latitude;
    let longitude = d.longitude;
    let locationLabel = d.locationLabel;
    if (latitude == null || longitude == null) {
      const geo = await geocode(`${locationLabel}, ${d.city}, ${d.region}, ${d.country}`);
      if (geo) {
        latitude = geo.latitude;
        longitude = geo.longitude;
        locationLabel = geo.label;
      }
    }

    const admin = createAdminClient();
    const { data: listing, error } = await admin.from('resource_listings').insert({
      organization_id: membership.organization_id,
      kind: d.kind,
      status: 'draft',
      title: d.title,
      category: d.category,
      subcategory: d.subcategory || null,
      quantity: d.quantity,
      unit: d.unit,
      condition_grade: d.conditionGrade,
      condition_notes: d.conditionNotes || null,
      harvested_at: toIso(d.harvestedAt),
      available_at: toIso(d.availableAt) || new Date().toISOString(),
      expires_at: toIso(d.expiresAt),
      asking_price: d.askingPrice ?? null,
      negotiable: d.negotiable,
      currency: d.currency,
      location_label: locationLabel,
      city: d.city,
      region: d.region,
      country: d.country,
      latitude: latitude ?? null,
      longitude: longitude ?? null,
      contamination_status: d.contaminationStatus,
      recurring_frequency: d.recurringFrequency,
      created_by: user.id
    }).select('*').single();
    if (error) throw error;

    await writeAudit({
      actorUserId: user.id,
      organizationId: membership.organization_id,
      action: 'listing.drafted',
      objectType: 'listing',
      objectId: listing.id,
      eventData: { kind: d.kind, category: d.category, quantity: d.quantity, unit: d.unit }
    });
    return NextResponse.json({ ok: true, data: listing });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not create listing' }, { status: 500 });
  }
}
