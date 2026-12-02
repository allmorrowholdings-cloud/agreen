import { publicEnv } from '@/lib/env';
import crypto from 'crypto';
import { stableReference } from '@/lib/intelligence';


function paymentCallback(provider:'paystack'|'flutterwave',orderId:string,appUrl:string){
  const configured=provider==='paystack'?process.env.PAYSTACK_CALLBACK_URL:process.env.FLUTTERWAVE_CALLBACK_URL;
  const url=new URL(configured||`${appUrl}/payments/callback`);
  url.searchParams.set('provider',provider);
  url.searchParams.set('order_id',orderId);
  return url.toString();
}
export type PaymentInit = {orderId:string;email:string;name?:string;phone?:string;amount:number;currency:string;provider?:'paystack'|'flutterwave'};
export async function initializePayment(input:PaymentInit){
  const provider=input.provider || (process.env.PAYMENT_PROVIDER as 'paystack'|'flutterwave') || 'paystack';
  const appUrl=publicEnv.appUrl;
  const reference=stableReference(provider==='paystack'?'CQPS':'CQFW');
  if(provider==='paystack'){
    const secret=process.env.PAYSTACK_SECRET_KEY; if(!secret) throw new Error('PAYSTACK_SECRET_KEY is not configured');
    const callback=paymentCallback('paystack',input.orderId,appUrl);
    const res=await fetch('https://api.paystack.co/transaction/initialize',{method:'POST',headers:{Authorization:`Bearer ${secret}`,'Content-Type':'application/json'},body:JSON.stringify({email:input.email,amount:String(Math.round(input.amount*100)),currency:input.currency,reference,callback_url:callback,channels:['card','mobile_money','bank_transfer'],metadata:JSON.stringify({order_id:input.orderId,source:'CIRQUVO'})})});
    const body=await res.json(); if(!res.ok || !body.status) throw new Error(body.message || 'Paystack initialization failed');
    return {provider,reference,url:body.data.authorization_url,providerData:body.data};
  }
  const secret=process.env.FLUTTERWAVE_SECRET_KEY; if(!secret) throw new Error('FLUTTERWAVE_SECRET_KEY is not configured');
  const callback=paymentCallback('flutterwave',input.orderId,appUrl);
  const payload={tx_ref:reference,amount:String(input.amount),currency:input.currency,redirect_url:callback,customer:{email:input.email,name:input.name||input.email,phonenumber:input.phone||''},customizations:{title:'aGreen',description:`Order ${input.orderId}`},meta:{order_id:input.orderId,source:'CIRQUVO'}};
  const hashedSecret=crypto.createHash('sha256').update(secret,'utf8').digest('hex'); const payloadHash=crypto.createHash('sha256').update(`${payload.amount}${payload.currency}${payload.customer.email}${payload.tx_ref}${hashedSecret}`,'utf8').digest('hex');
  const res=await fetch('https://api.flutterwave.com/v3/payments',{method:'POST',headers:{Authorization:`Bearer ${secret}`,'Content-Type':'application/json'},body:JSON.stringify({...payload,payload_hash:payloadHash})});
  const body=await res.json(); if(!res.ok || body.status!=='success') throw new Error(body.message || 'Flutterwave initialization failed');
  return {provider,reference,url:body.data.link,providerData:body.data};
}

export async function verifyPayment(provider:string, reference:string, transactionId?:string){
  if(provider==='paystack'){
    const secret=process.env.PAYSTACK_SECRET_KEY; if(!secret) throw new Error('PAYSTACK_SECRET_KEY is not configured');
    const res=await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,{headers:{Authorization:`Bearer ${secret}`},cache:'no-store'}); const body=await res.json();
    return {ok:res.ok && body.status && body.data?.status==='success',amount:Number(body.data?.amount||0)/100,currency:body.data?.currency,reference:body.data?.reference,providerId:String(body.data?.id||''),raw:body};
  }
  const secret=process.env.FLUTTERWAVE_SECRET_KEY; if(!secret) throw new Error('FLUTTERWAVE_SECRET_KEY is not configured');
  const endpoint=transactionId?`https://api.flutterwave.com/v3/transactions/${encodeURIComponent(transactionId)}/verify`:`https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref=${encodeURIComponent(reference)}`;
  const res=await fetch(endpoint,{headers:{Authorization:`Bearer ${secret}`},cache:'no-store'}); const body=await res.json();
  return {ok:res.ok && body.status==='success' && ['successful','succeeded'].includes(String(body.data?.status||'').toLowerCase()),amount:Number(body.data?.amount||0),currency:body.data?.currency,reference:body.data?.tx_ref,providerId:String(body.data?.id||transactionId||''),raw:body};
}

export function validPaystackSignature(raw:string,signature:string|null){const secret=process.env.PAYSTACK_SECRET_KEY;if(!secret||!signature)return false;const expected=crypto.createHmac('sha512',secret).update(raw).digest('hex');if(expected.length!==signature.length)return false;return crypto.timingSafeEqual(Buffer.from(expected),Buffer.from(signature));}
export function validFlutterwaveSignature(raw:string,signature:string|null,legacySignature?:string|null){const secret=process.env.FLUTTERWAVE_SECRET_HASH;if(!secret)return false;if(signature){const expected=crypto.createHmac('sha256',secret).update(raw).digest('base64');if(expected.length===signature.length&&crypto.timingSafeEqual(Buffer.from(expected),Buffer.from(signature)))return true;}if(legacySignature){if(secret.length!==legacySignature.length)return false;return crypto.timingSafeEqual(Buffer.from(secret),Buffer.from(legacySignature));}return false;}

export type PaystackRecipientInput={type:'mobile_money'|'ghipss';name:string;accountNumber:string;bankCode:string;currency?:string};
export async function createPaystackRecipient(input:PaystackRecipientInput){
  const secret=process.env.PAYSTACK_SECRET_KEY;if(!secret)throw new Error('PAYSTACK_SECRET_KEY is not configured');
  const res=await fetch('https://api.paystack.co/transferrecipient',{method:'POST',headers:{Authorization:`Bearer ${secret}`,'Content-Type':'application/json'},body:JSON.stringify({type:input.type,name:input.name,account_number:input.accountNumber,bank_code:input.bankCode,currency:input.currency||'GHS'})});
  const body=await res.json();if(!res.ok||!body.status||!body.data?.recipient_code)throw new Error(body.message||'Paystack payout account verification failed');
  return{recipientCode:String(body.data.recipient_code),recipientName:String(body.data.name||input.name),details:body.data.details||{}};
}

export async function initiatePaystackTransfer(input:{amount:number;recipientCode:string;reference:string;reason:string}){
  const secret=process.env.PAYSTACK_SECRET_KEY;if(!secret)throw new Error('PAYSTACK_SECRET_KEY is not configured');
  const res=await fetch('https://api.paystack.co/transfer',{method:'POST',headers:{Authorization:`Bearer ${secret}`,'Content-Type':'application/json'},body:JSON.stringify({source:'balance',amount:Math.round(input.amount*100),recipient:input.recipientCode,reference:input.reference,reason:input.reason})});
  const body=await res.json();if(!res.ok||!body.status||!body.data?.transfer_code)throw new Error(body.message||'Supplier payout could not be started');
  return{transferCode:String(body.data.transfer_code),status:String(body.data.status||'pending'),raw:body.data};
}
