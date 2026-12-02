import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { writeAudit } from '@/lib/audit';

export async function POST(req:Request){
  try{
    const supabase=await createClient();
    const {data:{user}}=await supabase.auth.getUser();
    if(!user)return NextResponse.json({error:'Unauthorized'},{status:401});
    const body=await req.json();
    const orderId=String(body.orderId||'');
    const proofType=String(body.proofType||'');
    const path=String(body.path||'');
    const fileName=String(body.fileName||'proof');
    const mimeType=String(body.mimeType||'application/octet-stream');
    if(!orderId||!['pickup','delivery'].includes(proofType)||!path)return NextResponse.json({error:'A valid proof upload is required.'},{status:400});
    const prefix=`${orderId}/${proofType}/`;
    if(!path.startsWith(prefix)||path.includes('..'))return NextResponse.json({error:'Invalid proof storage path.'},{status:400});

    const {data:shipment}=await supabase.from('shipments').select('*,order:orders(*)').eq('order_id',orderId).maybeSingle();
    if(!shipment)return NextResponse.json({error:'Shipment not found.'},{status:404});
    const order=shipment.order;
    const allowedOrgs=[order.supplier_org_id,order.buyer_org_id,shipment.logistics_org_id].filter(Boolean);
    const {data:member}=await supabase.from('organization_members').select('organization_id').eq('user_id',user.id).in('organization_id',allowedOrgs).limit(1).maybeSingle();
    if(!member)return NextResponse.json({error:'You cannot upload proof for this order.'},{status:403});

    const admin=createAdminClient();
    const objectName=path.slice(prefix.length);
    const {data:objects,error:listError}=await admin.storage.from('transaction-proof').list(prefix.replace(/\/$/,''),{search:objectName,limit:1});
    if(listError)throw listError;
    if(!(objects||[]).some((x:any)=>x.name===objectName))return NextResponse.json({error:'Uploaded proof file was not found.'},{status:409});

    const proof={storage_path:path,file_name:fileName.slice(0,220),mime_type:mimeType.slice(0,100),uploaded_at:new Date().toISOString(),uploaded_by:user.id};
    const {error}=await admin.from('shipments').update(proofType==='pickup'?{pickup_proof:proof}:{delivery_proof:proof}).eq('order_id',orderId);
    if(error)throw error;
    await writeAudit({actorUserId:user.id,organizationId:member.organization_id,action:`shipment.${proofType}_proof_uploaded`,objectType:'order',objectId:orderId,eventData:{path}});
    return NextResponse.json({ok:true});
  }catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Could not record proof'},{status:500})}
}
