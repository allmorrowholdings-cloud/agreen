import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

const allowed=new Map([['image/jpeg','jpg'],['image/png','png'],['image/webp','webp'],['application/pdf','pdf']]);

export async function POST(req:Request){
  try{
    const supabase=await createClient();
    const {data:{user}}=await supabase.auth.getUser();
    if(!user)return NextResponse.json({error:'Unauthorized'},{status:401});
    const body=await req.json();
    const orderId=String(body.orderId||'');
    const proofType=String(body.proofType||'');
    const contentType=String(body.contentType||'');
    const size=Number(body.size||0);
    if(!orderId||!['pickup','delivery'].includes(proofType))return NextResponse.json({error:'Invalid proof request.'},{status:400});
    const ext=allowed.get(contentType);
    if(!ext)return NextResponse.json({error:'Use JPG, PNG, WEBP or PDF.'},{status:415});
    if(!Number.isFinite(size)||size<=0||size>10*1024*1024)return NextResponse.json({error:'Proof files must be 10 MB or smaller.'},{status:413});

    const {data:shipment}=await supabase.from('shipments').select('*,order:orders(*)').eq('order_id',orderId).maybeSingle();
    if(!shipment)return NextResponse.json({error:'Shipment not found.'},{status:404});
    const order=shipment.order;
    const allowedOrgs=[order.supplier_org_id,order.buyer_org_id,shipment.logistics_org_id].filter(Boolean);
    const {data:member}=await supabase.from('organization_members').select('organization_id').eq('user_id',user.id).in('organization_id',allowedOrgs).limit(1).maybeSingle();
    if(!member)return NextResponse.json({error:'You cannot upload proof for this order.'},{status:403});
    if(proofType==='pickup' && !['pickup_scheduled','picked_up','in_transit','delivered'].includes(shipment.status))return NextResponse.json({error:'Pickup proof can be added after pickup is scheduled.'},{status:409});
    if(proofType==='delivery' && !['picked_up','in_transit','delivered'].includes(shipment.status))return NextResponse.json({error:'Delivery proof can be added after pickup has occurred.'},{status:409});

    const path=`${orderId}/${proofType}/${crypto.randomUUID()}.${ext}`;
    const admin=createAdminClient();
    const {data,error}=await admin.storage.from('transaction-proof').createSignedUploadUrl(path);
    if(error)throw error;
    return NextResponse.json({ok:true,path,token:data.token});
  }catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Could not prepare proof upload'},{status:500})}
}
