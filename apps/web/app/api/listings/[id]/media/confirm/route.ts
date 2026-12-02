import { NextResponse } from 'next/server';
import { requireApiWorkspace, apiError } from '@/lib/api-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { writeAudit } from '@/lib/audit';

export async function POST(req:Request,{params}:{params:Promise<{id:string}>}){
  try{
    const {id}=await params;
    const ctx=await requireApiWorkspace();
    if(ctx.membership.role==='finance')return NextResponse.json({error:'Finance-only members cannot upload listing media.'},{status:403});
    const body=await req.json();
    const path=String(body.path||'');
    const prefix=`${ctx.organization.id}/${id}/`;
    if(!path.startsWith(prefix)||path.includes('..'))return NextResponse.json({error:'Invalid storage path.'},{status:400});
    const admin=createAdminClient();
    const {data:listing}=await admin.from('resource_listings').select('id').eq('id',id).eq('organization_id',ctx.organization.id).maybeSingle();
    if(!listing)return NextResponse.json({error:'Listing not found.'},{status:404});
    const fileName=path.slice(prefix.length);
    const {data:objects,error:listError}=await admin.storage.from('listing-media').list(prefix.replace(/\/$/,''),{search:fileName,limit:1});
    if(listError)throw listError;
    if(!(objects||[]).some((x:any)=>x.name===fileName))return NextResponse.json({error:'Uploaded image was not found.'},{status:409});
    const {data:existing}=await admin.from('listing_media').select('id,public_url').eq('storage_path',path).maybeSingle();
    if(existing)return NextResponse.json({ok:true,data:existing});
    const {count}=await admin.from('listing_media').select('*',{count:'exact',head:true}).eq('listing_id',id);
    if((count||0)>=5)return NextResponse.json({error:'This listing already has the maximum of 5 photos.'},{status:409});
    const {data:pub}=admin.storage.from('listing-media').getPublicUrl(path);
    const {data:media,error}=await admin.from('listing_media').insert({listing_id:id,storage_path:path,public_url:pub.publicUrl,sort_order:count||0}).select('*').single();
    if(error)throw error;
    await writeAudit({actorUserId:ctx.user.id,organizationId:ctx.organization.id,action:'listing.media_added',objectType:'listing',objectId:id,eventData:{path}});
    return NextResponse.json({ok:true,data:media});
  }catch(error){const x=apiError(error,'Could not confirm image upload');return NextResponse.json({error:x.message},{status:x.status})}
}
