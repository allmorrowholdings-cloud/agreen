import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function GET(req:Request){
  try{
    const supabase=await createClient();
    const {data:{user}}=await supabase.auth.getUser();
    if(!user)return NextResponse.json({error:'Unauthorized'},{status:401});
    const url=new URL(req.url);
    const orderId=String(url.searchParams.get('orderId')||'');
    const proofType=String(url.searchParams.get('type')||'');
    if(!orderId||!['pickup','delivery'].includes(proofType))return NextResponse.json({error:'Invalid proof request.'},{status:400});
    const {data:shipment}=await supabase.from('shipments').select('*,order:orders(*)').eq('order_id',orderId).maybeSingle();
    if(!shipment)return NextResponse.json({error:'Shipment not found.'},{status:404});
    const order=shipment.order;
    const allowed=[order.supplier_org_id,order.buyer_org_id,shipment.logistics_org_id].filter(Boolean);
    const {data:member}=await supabase.from('organization_members').select('organization_id').eq('user_id',user.id).in('organization_id',allowed).limit(1).maybeSingle();
    if(!member)return NextResponse.json({error:'You cannot view proof for this order.'},{status:403});
    const proof=proofType==='pickup'?shipment.pickup_proof:shipment.delivery_proof;
    if(!proof?.storage_path)return NextResponse.json({error:'Proof has not been recorded.'},{status:404});
    const admin=createAdminClient();
    const {data,error}=await admin.storage.from('transaction-proof').createSignedUrl(proof.storage_path,300,{download:proof.file_name||`${proofType}-proof`});
    if(error||!data?.signedUrl)throw error||new Error('Could not create proof link.');
    return NextResponse.redirect(data.signedUrl,303);
  }catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Could not open proof'},{status:500})}
}
