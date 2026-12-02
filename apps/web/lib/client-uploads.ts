'use client';
import { appPath } from "@/lib/app-path";

import { createClient as createSupabaseClient } from '@/lib/supabase/client';

async function jsonOrError(response:Response,fallback='Request failed.'){
  const raw=await response.text();
  let body:any={};
  if(raw){
    try{body=JSON.parse(raw)}catch{
      const compact=raw.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,180);
      if(!response.ok)throw new Error(`aGreen request failed (HTTP ${response.status})${compact?`: ${compact}`:''}`);
    }
  }
  if(!response.ok)throw new Error(body.error||fallback);
  return body;
}

export async function uploadListingImage(listingId:string,file:File){
  const form=new FormData();
  form.append('listingId',listingId);
  form.append('file',file,file.name);
  const response=await fetch(appPath('/api/listing-media'),{method:'POST',body:form,cache:'no-store'});
  return jsonOrError(response,'Could not upload listing photo.');
}

export async function uploadShipmentProof(orderId:string,proofType:'pickup'|'delivery',file:File){
  const signed=await fetch(appPath('/api/shipments/proof/sign'),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({orderId,proofType,fileName:file.name,contentType:file.type,size:file.size})});
  const signBody=await jsonOrError(signed,'Could not prepare proof upload.');
  const supabase=createSupabaseClient();
  const {error}=await supabase.storage.from('transaction-proof').uploadToSignedUrl(signBody.path,signBody.token,file,{contentType:file.type});
  if(error)throw error;
  return jsonOrError(await fetch(appPath('/api/shipments/proof'),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({orderId,proofType,path:signBody.path,fileName:file.name,mimeType:file.type})}),'Could not confirm proof upload.');
}
