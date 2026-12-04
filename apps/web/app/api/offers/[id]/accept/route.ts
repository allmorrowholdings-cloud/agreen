import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { notifyUser } from '@/lib/notify';
import { writeAudit } from '@/lib/audit';
import { recomputeMatchesForListing } from '@/lib/matching';

const decisionRoles=new Set(['owner','admin','supplier','operator','enterprise_member']);

export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){
  try{
    const {id}=await params;
    const supabase=await createClient();
    const {data:{user}}=await supabase.auth.getUser();
    if(!user)return NextResponse.json({error:'Unauthorized'},{status:401});

    const body=await request.json();
    if(!body || !['accept','decline'].includes(body.action)){
      return NextResponse.json({error:'Select a valid offer decision.'},{status:400});
    }
    const action=body.action;
    const admin=createAdminClient();

    const {data:offer,error:offerError}=await admin
      .from('offers')
      .select('*,listing:resource_listings(id,title,status,organization_id)')
      .eq('id',id)
      .maybeSingle();
    if(offerError)throw offerError;
    if(!offer)return NextResponse.json({error:'Offer not found'},{status:404});

    const {data:member,error:memberError}=await admin
      .from('organization_members')
      .select('role')
      .eq('user_id',user.id)
      .eq('organization_id',offer.supplier_org_id)
      .maybeSingle();
    if(memberError)throw memberError;
    if(!member||!decisionRoles.has(String(member.role)))return NextResponse.json({error:'Only an authorized supplier team member can decide this offer.'},{status:403});
    if(offer.status!=='pending')return NextResponse.json({error:'Offer is no longer pending.'},{status:409});

    if(action==='decline'){
      const reason=String(body.reason||'').trim();
      if(reason.length<3)return NextResponse.json({error:'A reason is required when declining an offer.'},{status:400});
      const {data:updated,error:updateError}=await admin
        .from('offers')
        .update({status:'declined',decision_reason:reason.slice(0,500),decided_at:new Date().toISOString()})
        .eq('id',id)
        .eq('status','pending')
        .select('id,status')
        .maybeSingle();
      if(updateError)throw updateError;
      if(!updated)return NextResponse.json({error:'Offer was already decided by another user.'},{status:409});
      const {data:buyers}=await admin.from('organization_members').select('user_id').eq('organization_id',offer.buyer_org_id);
      await Promise.allSettled((buyers||[]).map((m:any)=>notifyUser(m.user_id,'Offer declined',`${offer.listing?.title||'Your offer'} was declined. Reason: ${reason.slice(0,180)}`,{listing_id:offer.listing_id,href:`/marketplace/${offer.listing_id}`,action_label:'View listing'})));
      await writeAudit({actorUserId:user.id,organizationId:offer.supplier_org_id,action:'offer.declined',objectType:'offer',objectId:id,eventData:{reason}});
      return NextResponse.json({ok:true});
    }

    const feePct=Math.max(0,Number(process.env.PLATFORM_FEE_PERCENT||3));
    const {data:orderId,error}=await admin.rpc('accept_offer_atomic',{p_offer_id:id,p_actor_user_id:user.id,p_fee_percent:feePct});
    if(error)throw error;
    await admin.from('offers').update({decided_at:new Date().toISOString()}).eq('id',id);
    const {data:order,error:orderError}=await admin.from('orders').select('*').eq('id',orderId).single();
    if(orderError)throw orderError;
    const {data:buyers}=await admin.from('organization_members').select('user_id').eq('organization_id',offer.buyer_org_id);
    await Promise.allSettled((buyers||[]).map((m:any)=>notifyUser(m.user_id,'Offer accepted',`${offer.listing?.title||'Your offer'} is reserved. Complete payment to continue.`,{order_id:order.id,href:`/orders/${order.id}`,action_label:'View order'})));
    await recomputeMatchesForListing(offer.listing_id);
    await writeAudit({actorUserId:user.id,organizationId:offer.supplier_org_id,action:'order.created',objectType:'order',objectId:order.id,eventData:{offer_id:offer.id,listing_id:offer.listing_id,total:offer.total}});
    return NextResponse.json({ok:true,orderId:order.id});
  }catch(error){
    console.error('[offer decision]',error);
    return NextResponse.json({error:error instanceof Error?error.message:'Could not update offer'},{status:500});
  }
}
