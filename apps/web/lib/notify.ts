
import { appPath } from "@/lib/app-path";
import { createAdminClient } from '@/lib/supabase/admin';
import { sendEmail } from '@/lib/providers/email';
import { sendWhatsApp } from '@/lib/providers/whatsapp';
import { sendSms } from '@/lib/providers/sms';
import { notificationDestination } from '@/lib/notification-destination';
import { publicEnv } from '@/lib/env';

export async function notifyUser(userId:string, title:string, body:string, data:Record<string,unknown>={}){
  if(!process.env.SUPABASE_SERVICE_ROLE_KEY) return;
  const admin=createAdminClient();
  const destination=notificationDestination(data);
  const normalizedData=destination && !data.href ? {...data,href:destination} : data;
  await admin.from('notifications').insert({user_id:userId,title,body,data:normalizedData});
  const {data:profile}=await admin.from('profiles').select('full_name,phone,phone_e164,notification_email,notification_sms,notification_whatsapp').eq('id',userId).maybeSingle();
  const {data:user}=await admin.auth.admin.getUserById(userId);
  const email=user?.user?.email;
  const phone=profile?.phone_e164 || profile?.phone;
  const actionUrl=destination ? new URL(appPath(destination), ensureTrailingSlash(publicEnv.appUrl)).toString() : null;
  const tasks:Promise<unknown>[]=[];
  if(profile?.notification_email!==false && email){
    const action=actionUrl?`<p style="margin:24px 0"><a href="${escapeHtml(actionUrl)}" style="display:inline-block;background:#070707;color:#fff;text-decoration:none;padding:12px 18px;border-radius:999px;font-weight:700">Open in aGreen</a></p>`:'';
    tasks.push(sendEmail(email,title,`<div style="font-family:Arial,sans-serif;color:#070707"><h2>${escapeHtml(title)}</h2><p>${escapeHtml(body)}</p>${action}<p style="color:#666666">aGreen · Value, before waste.</p></div>`));
  }
  if(profile?.notification_whatsapp && phone) tasks.push(sendWhatsApp(phone,`${title}\n${body}${actionUrl?`\n${actionUrl}`:''}`));
  if(profile?.notification_sms && phone) tasks.push(sendSms(phone,`${title}: ${body}${actionUrl?` ${actionUrl}`:''}`));
  await Promise.allSettled(tasks);
}
function ensureTrailingSlash(value:string){return value.endsWith('/')?value:`${value}/`;}
function escapeHtml(value:string){return value.replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]||c));}
