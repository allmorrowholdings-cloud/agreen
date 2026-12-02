import { NextResponse } from 'next/server';
import { validPaystackSignature } from '@/lib/providers/payments';
import { reconcilePayment } from '@/lib/payment-reconcile';
import { beginWebhookEvent, finishWebhookEvent } from '@/lib/webhook-events';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(request:Request){
  const raw=await request.text();
  if(!validPaystackSignature(raw,request.headers.get('x-paystack-signature')))return new NextResponse('invalid signature',{status:401});
  let event:any;
  try{event=JSON.parse(raw)}catch{return new NextResponse('invalid json',{status:400})}
  const reference=String(event?.data?.reference||'');
  const eventId=String(event?.id||`${event?.event||'event'}:${event?.data?.id||reference||'unknown'}`);
  const tracker=await beginWebhookEvent('paystack',eventId,raw);
  if(tracker.duplicate)return NextResponse.json({ok:true,duplicate:true});
  try{
    if(['transfer.success','transfer.failed','transfer.reversed'].includes(event.event)&&reference){
      const admin=createAdminClient(),status=event.event==='transfer.success'?'paid':'failed',now=new Date().toISOString();
      const{data:settlement,error}=await admin.from('settlements').update({status,paid_at:status==='paid'?now:null,note:status==='failed'?String(event?.data?.reason||event.event):null,provider_transfer_code:String(event?.data?.transfer_code||'')}).eq('payout_reference',reference).select('id,order_id').maybeSingle();
      if(error)throw error;if(settlement)await admin.from('orders').update({settlement_status:status}).eq('id',settlement.order_id);
      await finishWebhookEvent(tracker.id,settlement?'processed':'ignored',{event:event.event,settlement_id:settlement?.id||null});return NextResponse.json({ok:true});
    }
    if(event.event!=='charge.success'||!reference){await finishWebhookEvent(tracker.id,'ignored',{event:event.event});return NextResponse.json({ok:true})}
    const result=await reconcilePayment({provider:'paystack',reference,webhookEvent:event});
    await finishWebhookEvent(tracker.id,result.ok?'processed':'failed',{reason:result.reason,order_id:'orderId'in result?result.orderId:null});
    return NextResponse.json({ok:true});
  }catch(error){await finishWebhookEvent(tracker.id,'failed',{error:error instanceof Error?error.message:'processing_failed'});return NextResponse.json({ok:false},{status:500})}
}
