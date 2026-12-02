import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { shipmentUpdateSchema } from '@/lib/validation';
import { notifyUser } from '@/lib/notify';
import { writeAudit } from '@/lib/audit';

const orderStatus:Record<string,string>={pickup_scheduled:'pickup_scheduled',picked_up:'in_transit',in_transit:'in_transit',delivered:'delivered',cancelled:'cancelled'};
const transitions:Record<string,string[]>={unassigned:['pickup_scheduled','cancelled'],quoted:['pickup_scheduled','cancelled'],assigned:['pickup_scheduled','cancelled'],pickup_scheduled:['picked_up','cancelled'],picked_up:['in_transit','delivered'],in_transit:['delivered'],delivered:[],cancelled:[]};

export async function POST(req:Request){
  try{
    const supabase=await createClient();
    const {data:{user}}=await supabase.auth.getUser();
    if(!user)return NextResponse.json({error:'Unauthorized'},{status:401});
    const parsed=shipmentUpdateSchema.safeParse(await req.json());
    if(!parsed.success)return NextResponse.json({error:parsed.error.issues[0]?.message||'Invalid movement update'},{status:400});
    const d=parsed.data;
    const {data:shipment}=await supabase.from('shipments').select('*,order:orders(*)').eq('order_id',d.orderId).maybeSingle();
    if(!shipment)return NextResponse.json({error:'Shipment not found.'},{status:404});
    const order=shipment.order;
    if(order.payment_status!=='paid'&&d.status!=='cancelled')return NextResponse.json({error:'Movement cannot start until payment is verified.'},{status:409});
    if(d.status==='cancelled'&&order.payment_status==='paid')return NextResponse.json({error:'A paid movement cannot be cancelled here. Open a dispute so payment/refund handling remains traceable.'},{status:409});
    if(!(transitions[shipment.status]||[]).includes(d.status))return NextResponse.json({error:`Cannot move shipment from ${shipment.status} to ${d.status}.`},{status:409});

    const candidateOrgIds=[order.supplier_org_id,order.buyer_org_id,shipment.logistics_org_id].filter(Boolean);
    const {data:membership}=await supabase.from('organization_members').select('organization_id,role').eq('user_id',user.id).in('organization_id',candidateOrgIds).limit(1).maybeSingle();
    if(!membership)return NextResponse.json({error:'You cannot update this movement.'},{status:403});
    if(shipment.logistics_org_id&&['picked_up','in_transit','delivered'].includes(d.status)&&membership.organization_id!==shipment.logistics_org_id)return NextResponse.json({error:'Only the assigned logistics partner can confirm transport milestones.'},{status:403});
    if(d.status==='picked_up'&&!shipment.pickup_proof)return NextResponse.json({error:'Upload pickup proof before confirming collection.'},{status:409});
    if(d.status==='delivered'&&(!shipment.pickup_proof||!shipment.delivery_proof))return NextResponse.json({error:'Pickup and delivery proof must be recorded before delivery can be confirmed.'},{status:409});

    const admin=createAdminClient();
    const now=new Date().toISOString();
    const patch:any={status:d.status,notes:d.notes||shipment.notes};
    if(d.pickupAt)patch.pickup_at=new Date(d.pickupAt).toISOString();
    if(d.etaAt)patch.eta_at=new Date(d.etaAt).toISOString();
    if(d.status==='picked_up')patch.picked_up_at=now;
    if(d.status==='delivered')patch.delivered_at=now;
    await admin.from('shipments').update(patch).eq('order_id',d.orderId);
    await admin.from('orders').update({status:orderStatus[d.status]}).eq('id',d.orderId);
    if(d.status==='cancelled'){
      const partial=Boolean(order.terms?.partial_fill);
      if(partial){
        const {data:listing}=await admin.from('resource_listings').select('quantity').eq('id',order.listing_id).single();
        await admin.from('resource_listings').update({quantity:Number(listing?.quantity||0)+Number(order.quantity),status:'active'}).eq('id',order.listing_id);
      }else{
        await admin.from('resource_listings').update({status:'active'}).eq('id',order.listing_id);
      }
      if(order.offer_id)await admin.from('offers').update({status:'withdrawn'}).eq('id',order.offer_id);
    }
    for(const orgId of [order.supplier_org_id,order.buyer_org_id]){
      const {data:members}=await admin.from('organization_members').select('user_id').eq('organization_id',orgId);
      for(const m of members||[])if(m.user_id!==user.id)await notifyUser(m.user_id,'Movement updated',`Order ${d.orderId.slice(0,8).toUpperCase()} is now ${d.status.replaceAll('_',' ')}.`,{order_id:d.orderId});
    }
    await writeAudit({actorUserId:user.id,organizationId:membership.organization_id,action:`shipment.${d.status}`,objectType:'order',objectId:d.orderId,eventData:{shipment_status:d.status}});
    return NextResponse.json({ok:true});
  }catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Could not update shipment'},{status:500})}
}
