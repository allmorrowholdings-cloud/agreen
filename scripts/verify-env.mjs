const fail=[];const warn=[];
const required=['NEXT_PUBLIC_APP_URL','NEXT_PUBLIC_SUPABASE_URL','NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY','SUPABASE_SERVICE_ROLE_KEY','SUPABASE_DB_URL','CRON_SECRET','PLATFORM_ADMIN_EMAILS'];
for(const k of required)if(!String(process.env[k]||'').trim())fail.push(`${k} is required`);
const provider=(process.env.PAYMENT_PROVIDER||'paystack').toLowerCase();
if(!['paystack','flutterwave'].includes(provider))fail.push('PAYMENT_PROVIDER must be paystack or flutterwave');
if(provider==='paystack')for(const k of ['PAYSTACK_SECRET_KEY','PAYSTACK_PUBLIC_KEY'])if(!process.env[k])fail.push(`${k} is required for Paystack`);
if(provider==='flutterwave')for(const k of ['FLUTTERWAVE_SECRET_KEY','FLUTTERWAVE_PUBLIC_KEY','FLUTTERWAVE_SECRET_HASH'])if(!process.env[k])fail.push(`${k} is required for Flutterwave`);
const payoutProvider=(process.env.PAYOUT_PROVIDER||'paystack').toLowerCase();
if(payoutProvider!=='paystack')fail.push('PAYOUT_PROVIDER currently supports paystack only');
if(!process.env.PAYSTACK_SECRET_KEY)fail.push('PAYSTACK_SECRET_KEY is required for supplier payouts');
for(const k of ['NEXT_PUBLIC_APP_URL','NEXT_PUBLIC_SUPABASE_URL']){const v=process.env[k];if(v){try{new URL(v)}catch{fail.push(`${k} must be a valid URL`)}}}
if(process.env.NEXT_PUBLIC_APP_URL?.startsWith('http://')&&!process.env.NEXT_PUBLIC_APP_URL.includes('localhost'))warn.push('NEXT_PUBLIC_APP_URL should use HTTPS in production');
if((process.env.CRON_SECRET||'').length<24)warn.push('CRON_SECRET should be at least 24 random characters');
if((process.env.PLATFORM_ADMIN_EMAILS||'').includes('example.com'))fail.push('Replace placeholder PLATFORM_ADMIN_EMAILS');
const configured=(keys)=>keys.every(k=>Boolean(process.env[k]));
const integrations={
  mapbox:configured(['MAPBOX_ACCESS_TOKEN']),
  whatsapp:configured(['WHATSAPP_ACCESS_TOKEN','WHATSAPP_PHONE_NUMBER_ID','WHATSAPP_VERIFY_TOKEN','WHATSAPP_APP_SECRET']),
  sms:configured(['ARKESEL_API_KEY']),
  email:configured(['RESEND_API_KEY','RESEND_FROM','SUPPORT_EMAIL']),
  sentry:configured(['NEXT_PUBLIC_SENTRY_DSN']),
  intelligence:Boolean(process.env.INTELLIGENCE_API_URL)
};
const strict=process.argv.includes('--launch')||process.env.CIRQUVO_STRICT_LAUNCH==='true';
if(strict){
  if(!integrations.mapbox)fail.push('Mapbox production credentials are required for launch verification');
  if(!integrations.whatsapp)fail.push('WhatsApp Cloud API credentials, verify token and app secret are required for launch verification');
  if(!integrations.email)fail.push('Resend sender/API/support email are required for launch verification');
}
if(fail.length){console.error('CIRQUVO environment verification failed:\n- '+fail.join('\n- '));process.exit(1)}
console.log('CIRQUVO environment verification: OK');
console.log(`Payment provider: ${provider}`);
console.log(`Payout provider: ${payoutProvider}`);
console.log('Integrations:',Object.entries(integrations).map(([k,v])=>`${k}=${v?'configured':'not configured'}`).join(', '));
if(warn.length)console.warn('Warnings:\n- '+warn.join('\n- '));
