import { NextResponse } from 'next/server';
import { validFlutterwaveSignature } from '@/lib/providers/payments';
import { reconcilePayment } from '@/lib/payment-reconcile';
import { beginWebhookEvent, finishWebhookEvent } from '@/lib/webhook-events';

export async function POST(request:Request){
  const raw=await request.text();
  const current=request.headers.get('flutterwave-signature');
  const legacy=request.headers.get('verif-hash');
  if(!validFlutterwaveSignature(raw,current,legacy))return new NextResponse('invalid signature',{status:401});
  let event:any;
  try{event=JSON.parse(raw)}catch{return new NextResponse('invalid json',{status:400})}
  const data=event?.data||{};
  const reference=String(data?.tx_ref||'');
  const eventId=String(event?.id||`${event?.type||'event'}:${data?.id||reference||'unknown'}`);
  const tracker=await beginWebhookEvent('flutterwave',eventId,raw);
  if(tracker.duplicate)return NextResponse.json({ok:true,duplicate:true});
  try{
    const successEvent=event.type==='charge.completed'||['successful','succeeded'].includes(String(data.status||'').toLowerCase());
    if(!successEvent||!reference){await finishWebhookEvent(tracker.id,'ignored',{event:event.type});return NextResponse.json({ok:true})}
    const result=await reconcilePayment({provider:'flutterwave',reference,transactionId:String(data.id||''),webhookEvent:event});
    await finishWebhookEvent(tracker.id,result.ok?'processed':'failed',{reason:result.reason,order_id:'orderId'in result?result.orderId:null});
    return NextResponse.json({ok:true});
  }catch(error){await finishWebhookEvent(tracker.id,'failed',{error:error instanceof Error?error.message:'processing_failed'});return NextResponse.json({ok:false},{status:500})}
}
