import {NextResponse} from 'next/server';
import {createAdminClient} from '@/lib/supabase/admin';
import {reconcilePayment} from '@/lib/payment-reconcile';
import {timingSafeTextEqual} from '@/lib/security';

export async function GET(request:Request){
  const token=request.headers.get('authorization')?.replace(/^Bearer\s+/i,'')||new URL(request.url).searchParams.get('secret');
  if(!timingSafeTextEqual(token,process.env.CRON_SECRET))return NextResponse.json({error:'Unauthorized'},{status:401});
  const admin=createAdminClient();
  const since=new Date(Date.now()-48*3600000).toISOString();
  const{data:pending}=await admin.from('payments').select('provider,provider_reference').eq('status','pending').gte('created_at',since).order('created_at',{ascending:true}).limit(50);
  let verified=0,failed=0;
  for(const p of pending||[]){
    try{const result=await reconcilePayment({provider:p.provider==='flutterwave'?'flutterwave':'paystack',reference:p.provider_reference});if(result.ok)verified++;else failed++}catch{failed++}
  }
  return NextResponse.json({ok:true,checked:(pending||[]).length,verified,failed,time:new Date().toISOString()});
}
