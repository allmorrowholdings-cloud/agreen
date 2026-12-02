import { createAdminClient } from '@/lib/supabase/admin';
import { verifyPayment } from '@/lib/providers/payments';
import { notifyUser } from '@/lib/notify';
import { writeAudit } from '@/lib/audit';

export async function reconcilePayment(input:{provider:'paystack'|'flutterwave';reference:string;transactionId?:string;webhookEvent?:unknown}){
  const admin=createAdminClient();
  const {data:payment}=await admin.from('payments').select('*,order:orders(*)').eq('provider',input.provider).eq('provider_reference',input.reference).maybeSingle();
  if(!payment)return {ok:false,reason:'payment_not_found'} as const;
  if(payment.status==='success')return {ok:true,reason:'already_success',orderId:payment.order_id} as const;
  const verified=await verifyPayment(input.provider,input.reference,input.transactionId);
  const amountOk=Math.abs(Number(verified.amount)-Number(payment.amount))<0.01;
  const currencyOk=String(verified.currency||'').toUpperCase()===String(payment.currency||'').toUpperCase();
  const referenceOk=String(verified.reference||'')===String(input.reference);
  const history=Array.isArray(payment.webhook_history)?payment.webhook_history:[];
  if(!(verified.ok&&amountOk&&currencyOk&&referenceOk)){
    await admin.from('payments').update({status:'failed',metadata:{...(payment.metadata||{}),last_verification:verified.raw},webhook_history:input.webhookEvent?[...history,input.webhookEvent]:history}).eq('id',payment.id);
    return {ok:false,reason:'verification_failed',orderId:payment.order_id} as const;
  }
  const now=new Date().toISOString();
  await admin.from('payments').update({status:'success',provider_transaction_id:verified.providerId,paid_at:now,metadata:{...(payment.metadata||{}),last_verification:verified.raw},webhook_history:input.webhookEvent?[...history,input.webhookEvent]:history}).eq('id',payment.id);
  const order=payment.order;
  if(order.status==='cancelled'){
    await admin.from('orders').update({payment_status:'paid',status:'disputed'}).eq('id',payment.order_id);
    await admin.from('disputes').insert({order_id:payment.order_id,opened_by:null,reason:'Payment received after cancellation',detail:'The gateway verified a successful payment after this order had already been cancelled. Operations must reconcile the payment manually before any further action.'});
    for(const orgId of [order.supplier_org_id,order.buyer_org_id]){
      const{data:members}=await admin.from('organization_members').select('user_id').eq('organization_id',orgId);
      for(const m of members||[])await notifyUser(m.user_id,'Payment requires review',`A payment for cancelled order ${payment.order_id.slice(0,8).toUpperCase()} was verified and has been routed to dispute review.`,{order_id:payment.order_id});
    }
    await writeAudit({organizationId:order.buyer_org_id,action:'payment.late_after_cancellation',objectType:'order',objectId:payment.order_id,eventData:{provider:input.provider,reference:input.reference,amount:verified.amount}});
    return {ok:true,reason:'late_payment_disputed',orderId:payment.order_id} as const;
  }
  const{data:shipment}=await admin.from('shipments').select('status').eq('order_id',payment.order_id).maybeSingle();
  await admin.from('orders').update({payment_status:'paid',status:shipment?.status==='pickup_scheduled'?'pickup_scheduled':'paid'}).eq('id',payment.order_id).neq('payment_status','paid');
  for(const orgId of [order.supplier_org_id,order.buyer_org_id]){
    const{data:members}=await admin.from('organization_members').select('user_id').eq('organization_id',orgId);
    for(const m of members||[])await notifyUser(m.user_id,'Payment verified',`Order ${payment.order_id.slice(0,8).toUpperCase()} has been paid and is ready for movement.`,{order_id:payment.order_id});
  }
  await writeAudit({organizationId:order.buyer_org_id,action:'payment.verified',objectType:'order',objectId:payment.order_id,eventData:{provider:input.provider,reference:input.reference,amount:verified.amount}});
  return {ok:true,reason:'verified',orderId:payment.order_id} as const;
}
