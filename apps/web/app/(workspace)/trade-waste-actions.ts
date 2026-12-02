'use server';
import {randomUUID} from 'crypto';
import {revalidatePath} from 'next/cache';
import {redirect} from 'next/navigation';
import {createAdminClient} from '@/lib/supabase/admin';
import {getWorkspaceContext} from '@/lib/workspace';

function text(fd:FormData,key:string){return String(fd.get(key)||'').trim()}
function numberValue(fd:FormData,key:string){const v=text(fd,key);return v===''?null:Number(v)}
function tradeReference(){const day=new Date().toISOString().slice(2,10).replaceAll('-','');return `TW-${day}-${randomUUID().slice(0,6).toUpperCase()}`}

export async function createTradeWasteRequest(fd:FormData){
  const ctx=await getWorkspaceContext();
  if(!ctx.membership)redirect('/onboarding');
  const org=ctx.membership.organization as any;
  const quantity=numberValue(fd,'quantity');
  if(quantity===null||!Number.isFinite(quantity)||quantity<50)redirect('/trade-waste?error=quantity');
  const materialSlug=text(fd,'materialSlug');
  if(!materialSlug)redirect('/trade-waste?error=material');
  const latitude=numberValue(fd,'latitude'),longitude=numberValue(fd,'longitude');
  if(latitude!==null&&(latitude < -90||latitude > 90))redirect('/trade-waste?error=location');
  if(longitude!==null&&(longitude < -180||longitude > 180))redirect('/trade-waste?error=location');
  const admin=createAdminClient();
  const{data:material}=await admin.from('material_catalog').select('slug,name,category,restricted').eq('slug',materialSlug).eq('active',true).maybeSingle();
  if(!material)redirect('/trade-waste?error=unavailable');
  if(material.restricted)redirect('/trade-waste?error=restricted');
  const reference=tradeReference();
  const{error}=await admin.from('pickup_requests').insert({
    organization_id:org.id,requested_by:ctx.user.id,source_channel:'trade_waste',trade_reference:reference,
    material_slug:material.slug,material_label:material.name,estimated_quantity:quantity,unit:text(fd,'unit')||'pieces',mode:'pickup',
    pickup_address:text(fd,'address')||null,city:text(fd,'city')||org.city||null,region:text(fd,'region')||org.region||null,
    country:text(fd,'country')||org.country||'Ghana',preferred_window:text(fd,'window')||null,accessibility_notes:text(fd,'notes')||null,
    latitude,longitude
  });
  if(error){console.error('[trade waste create]',error);redirect('/trade-waste?error=failed');}
  revalidatePath('/trade-waste');revalidatePath('/collector');
  redirect(`/trade-waste?created=${encodeURIComponent(reference)}`);
}

export async function cancelTradeWasteRequest(fd:FormData){
  const ctx=await getWorkspaceContext();
  if(!ctx.membership)redirect('/onboarding');
  const org=ctx.membership.organization as any,id=text(fd,'id');
  const admin=createAdminClient();
  const{data:row}=await admin.from('pickup_requests').select('id,organization_id,status,source_channel').eq('id',id).maybeSingle();
  if(!row||row.organization_id!==org.id||row.source_channel!=='trade_waste')throw new Error('Trade request not found.');
  if(!['requested','assigned'].includes(row.status))throw new Error('This trade can no longer be cancelled.');
  const{error}=await admin.from('pickup_requests').update({status:'cancelled',updated_at:new Date().toISOString()}).eq('id',id);
  if(error){console.error('[trade waste create]',error);redirect('/trade-waste?error=failed');}
  revalidatePath('/trade-waste');revalidatePath('/collector');
}
