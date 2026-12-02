
import { appPath } from "@/lib/app-path";
import {NextResponse} from 'next/server';
import {createAdminClient} from '@/lib/supabase/admin';
import {reconcilePayment} from '@/lib/payment-reconcile';

export async function GET(request:Request){
  const url=new URL(request.url);
  const provider=url.searchParams.get('provider')==='flutterwave'?'flutterwave':'paystack';
  const orderId=url.searchParams.get('order_id')||'';
  const reference=provider==='paystack'?(url.searchParams.get('reference')||url.searchParams.get('trxref')||''):(url.searchParams.get('tx_ref')||'');
  const transactionId=url.searchParams.get('transaction_id')||undefined;
  if(!orderId||!reference)return NextResponse.redirect(new URL(appPath('/dashboard?payment=invalid'),url.origin));
  try{
    const admin=createAdminClient();
    const{data:payment}=await admin.from('payments').select('id').eq('order_id',orderId).eq('provider',provider).eq('provider_reference',reference).maybeSingle();
    if(!payment)return NextResponse.redirect(new URL(appPath(`/orders/${orderId}?payment=not_found`),url.origin));
    const result=await reconcilePayment({provider,reference,transactionId});
    return NextResponse.redirect(new URL(appPath(`/orders/${orderId}?payment=${result.ok?'success':'failed'}`),url.origin));
  }catch{return NextResponse.redirect(new URL(appPath(`/orders/${orderId}?payment=error`),url.origin))}
}
