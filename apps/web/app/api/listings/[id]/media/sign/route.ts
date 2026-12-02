import { NextResponse } from 'next/server';
import { requireApiWorkspace, apiError } from '@/lib/api-auth';
import { createAdminClient } from '@/lib/supabase/admin';

const allowed = new Map([['image/jpeg','jpg'],['image/png','png'],['image/webp','webp']]);

export async function POST(req:Request,{params}:{params:Promise<{id:string}>}){
  try{
    const {id}=await params;
    const ctx=await requireApiWorkspace();
    if(ctx.membership.role==='finance')return NextResponse.json({error:'Finance-only members cannot upload listing media.'},{status:403});
    const body=await req.json();
    const contentType=String(body.contentType||'');
    const size=Number(body.size||0);
    const ext=allowed.get(contentType);
    const maxMb=Math.max(1,Number(process.env.MAX_UPLOAD_MB||6));
    if(!ext)return NextResponse.json({error:'Use JPG, PNG or WEBP.'},{status:415});
    if(!Number.isFinite(size)||size<=0||size>maxMb*1024*1024)return NextResponse.json({error:`Image must be ${maxMb} MB or smaller.`},{status:413});
    const admin=createAdminClient();
    const {data:listing}=await admin.from('resource_listings').select('id,organization_id').eq('id',id).eq('organization_id',ctx.organization.id).maybeSingle();
    if(!listing)return NextResponse.json({error:'Listing not found.'},{status:404});
    const {count}=await admin.from('listing_media').select('*',{count:'exact',head:true}).eq('listing_id',id);
    if((count||0)>=5)return NextResponse.json({error:'This listing already has the maximum of 5 photos.'},{status:409});
    const path=`${ctx.organization.id}/${id}/${crypto.randomUUID()}.${ext}`;
    const {data,error}=await admin.storage.from('listing-media').createSignedUploadUrl(path);
    if(error)throw error;
    return NextResponse.json({ok:true,path,token:data.token});
  }catch(error){const x=apiError(error,'Could not prepare image upload');return NextResponse.json({error:x.message},{status:x.status})}
}
