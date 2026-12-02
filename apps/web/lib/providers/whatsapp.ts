import crypto from 'crypto';

export async function sendWhatsApp(to:string, body:string){
  const token=process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneId=process.env.WHATSAPP_PHONE_NUMBER_ID;
  const version=process.env.WHATSAPP_API_VERSION || 'v25.0';
  if(!token || !phoneId) return {skipped:true,reason:'WhatsApp not configured'};
  const res=await fetch(`https://graph.facebook.com/${version}/${phoneId}/messages`,{
    method:'POST',
    headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},
    body:JSON.stringify({messaging_product:'whatsapp',recipient_type:'individual',to,text:{preview_url:false,body}}),
    cache:'no-store'
  });
  const data=await res.json().catch(()=>({}));
  if(!res.ok) throw new Error(data?.error?.message || 'WhatsApp send failed');
  return data;
}

export function validWhatsAppSignature(raw:string, signature:string|null){
  const secret=process.env.WHATSAPP_APP_SECRET;
  if(!secret || !signature || !signature.startsWith('sha256=')) return false;
  const expected=`sha256=${crypto.createHmac('sha256',secret).update(raw).digest('hex')}`;
  if(expected.length!==signature.length)return false;
  return crypto.timingSafeEqual(Buffer.from(expected),Buffer.from(signature));
}
