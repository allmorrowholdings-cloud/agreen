export async function sendSms(to:string, message:string){
  // ARKESEL_* is the canonical CIRQUVO environment naming. Keep ARKSEL_* as a legacy fallback.
  const key=process.env.ARKESEL_API_KEY || process.env.ARKSEL_API_KEY;
  const sender=process.env.ARKESEL_SENDER_ID || process.env.ARKSEL_SENDER_ID || 'CIRQUVO';
  if(!key) return {skipped:true,reason:'SMS provider not configured'};
  const res=await fetch('https://sms.arkesel.com/api/v2/sms/send',{method:'POST',headers:{'api-key':key,'Content-Type':'application/json'},body:JSON.stringify({sender,message,recipients:[to]})});
  const data=await res.json().catch(()=>({}));
  if(!res.ok) throw new Error(data?.message || 'SMS send failed');
  return data;
}
