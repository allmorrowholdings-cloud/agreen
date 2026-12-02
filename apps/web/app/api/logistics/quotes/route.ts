import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { logisticsQuoteSchema } from '@/lib/validation';
import { notifyUser } from '@/lib/notify';
import { writeAudit } from '@/lib/audit';

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const parsed = logisticsQuoteSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid quote' }, { status: 400 });
    const d = parsed.data;

    const { data: member } = await supabase
      .from('organization_members')
      .select('organization_id,role,organization:organizations(type,verification_status)')
      .eq('user_id', user.id)
      .limit(1)
      .maybeSingle();
    if (!member || !['logistics', 'owner', 'admin'].includes(member.role)) return NextResponse.json({ error: 'A logistics workspace is required to quote.' }, { status: 403 });
    if ((member as any).organization?.verification_status !== 'verified') return NextResponse.json({ error: 'Your logistics organization must be verified before quoting.' }, { status: 403 });

    const admin = createAdminClient();
    const { data: order } = await admin.from('orders').select('*').eq('id', d.orderId).maybeSingle();
    if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    if (!['awaiting_payment', 'paid'].includes(order.status)) return NextResponse.json({ error: 'This order is not open for logistics quotes.' }, { status: 409 });

    const { data: quote, error } = await admin.from('logistics_quotes').insert({
      order_id: d.orderId,
      logistics_org_id: member.organization_id,
      amount: d.amount,
      currency: order.currency,
      estimated_pickup_at: new Date(d.estimatedPickupAt).toISOString(),
      eta_hours: d.etaHours,
      notes: d.notes || null,
      created_by: user.id
    }).select('*').single();
    if (error) throw error;

    await admin.from('shipments').update({ status: 'quoted' }).eq('order_id', order.id).eq('status', 'unassigned');
    for (const orgId of [order.buyer_org_id, order.supplier_org_id]) {
      const { data: members } = await admin.from('organization_members').select('user_id').eq('organization_id', orgId);
      for (const m of members || []) await notifyUser(m.user_id, 'Logistics quote received', `A logistics partner quoted GHS ${Number(d.amount).toLocaleString()} for order ${order.id.slice(0, 8).toUpperCase()}.`, { order_id: order.id, quote_id: quote.id });
    }
    await writeAudit({ actorUserId: user.id, organizationId: member.organization_id, action: 'logistics.quote_created', objectType: 'order', objectId: order.id, eventData: { quote_id: quote.id, amount: d.amount } });
    return NextResponse.json({ ok: true, data: quote });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not submit logistics quote' }, { status: 500 });
  }
}
