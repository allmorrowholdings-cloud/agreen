import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { writeAudit } from '@/lib/audit';
import { notifyUser } from '@/lib/notify';
import { recomputeMatchesForListing } from '@/lib/matching';

export async function POST(_:Request,{params}:{params:Promise<{id:string}>}){
  try{
    const {id}=await params;
    const supabase=await createClient();
    const {data:{user}}=await supabase.auth.getUser();
    if(!user)return NextResponse.json({error:'Unauthorized'},{status:401});
    const {data:order}=await supabase.from('orders').select('*').eq('id',id).maybeSingle();
    if(!order)return NextResponse.json({error:'Order not found.'},{status:404});
    const {data:membership}=await supabase.from('organization_members').select('organization_id').eq('user_id',user.id).in('organization_id',[order.supplier_org_id,order.buyer_org_id]).limit(1).maybeSingle();
    if(!membership)return NextResponse.json({error:'Only an order party can cancel this order.'},{status:403});
    if(order.payment_status==='paid'||order.status!=='awaiting_payment')return NextResponse.json({error:'Only unpaid orders awaiting payment can be cancelled. Use the dispute workflow after payment or movement begins.'},{status:409});
    const admin=createAdminClient();
    const {count:paymentAttempts}=await admin.from('payments').select('*',{count:'exact',head:true}).eq('order_id',id);
    if((paymentAttempts||0)>0)return NextResponse.json({error:'Checkout has already been initialized for this order. Do not cancel while a payment session may still complete; contact aGreen operations if the order must be stopped.'},{status:409});

    const partial=Boolean(order.terms?.partial_fill);
    if(partial){
      const {data:listing}=await admin.from('resource_listings').select('quantity').eq('id',order.listing_id).single();
      await admin.from('resource_listings').update({quantity:Number(listing?.quantity||0)+Number(order.quantity),status:'active'}).eq('id',order.listing_id);
    }else{
      await admin.from('resource_listings').update({status:'active'}).eq('id',order.listing_id);
    }
    await admin.from('orders').update({status:'cancelled'}).eq('id',id);
    await admin.from('shipments').update({status:'cancelled'}).eq('order_id',id);
    if(order.offer_id)await admin.from('offers').update({status:'withdrawn'}).eq('id',order.offer_id);
    await recomputeMatchesForListing(order.listing_id);

    for(const orgId of [order.supplier_org_id,order.buyer_org_id]){
      const {data:members}=await admin.from('organization_members').select('user_id').eq('organization_id',orgId);
      for(const m of members||[])if(m.user_id!==user.id)await notifyUser(m.user_id,'Order cancelled',`Order ${id.slice(0,8).toUpperCase()} was cancelled before payment. The resource has been returned to available supply.`,{order_id:id});
    }
    await writeAudit({actorUserId:user.id,organizationId:membership.organization_id,action:'order.cancelled',objectType:'order',objectId:id,eventData:{before_payment:true}});
    return NextResponse.json({ok:true});
  }catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Could not cancel order'},{status:500})}
}
