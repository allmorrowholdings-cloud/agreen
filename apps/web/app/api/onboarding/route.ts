import { publicEnv } from '@/lib/env';
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { onboardingSchema } from '@/lib/validation';
import { geocode } from '@/lib/providers/mapbox';
import { writeAudit } from '@/lib/audit';
import { normalizePhone } from '@/lib/security';
import { adminEmails, ensurePlatformRole } from '@/lib/workspace';
import { sendEmail } from '@/lib/providers/email';

function esc(v:string){return v.replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]||c))}
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {data:{user},error:authError}=await supabase.auth.getUser();
    if(authError||!user)return NextResponse.json({error:'Unauthorized'},{status:401});
    const membershipClient=process.env.SUPABASE_SERVICE_ROLE_KEY
      ? createAdminClient()
      : supabase;
    const {data:existingMembership,error:membershipError}
      = await membershipClient.from('organization_members')
        .select('organization_id')
        .eq('user_id',user.id)
        .limit(1)
        .maybeSingle();

    if(membershipError){
      console.error('[onboarding] membership lookup failed',membershipError);
      return NextResponse.json(
        {error:'Unable to verify your workspace. Please try again.'},
        {status:503}
      );
    }

    if(existingMembership){
      return NextResponse.json({
        ok:true,
        existing:true,
        redirectTo:'/entry'
      });
    }

    const parsed=onboardingSchema.safeParse(await request.json());
    if(!parsed.success)return NextResponse.json({error:parsed.error.issues[0]?.message||'Invalid input'},{status:400});
    const d=parsed.data;
    const slugBase=d.organizationName.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,70)||'organization';
    const slug=`${slugBase}-${crypto.randomUUID().slice(0,6)}`,organizationId=crypto.randomUUID();
    const geo=d.city?await geocode([d.city,d.region,d.country].filter(Boolean).join(', ')):null;
    const{error:organizationError}=await supabase.from('organizations').insert({id:organizationId,name:d.organizationName,slug,type:d.organizationType,phone:d.phone||null,city:d.city||null,region:d.region||null,country:d.country,latitude:geo?.latitude??null,longitude:geo?.longitude??null,created_by:user.id});
    if(organizationError)throw organizationError;
    const{error:memberError}=await supabase.from('organization_members').insert({organization_id:organizationId,user_id:user.id,role:d.role});
    if(memberError){const{error:cleanupError}=await supabase.from('organizations').delete().eq('id',organizationId).eq('created_by',user.id);if(cleanupError)console.error('[onboarding] failed to clean up incomplete workspace',cleanupError);throw memberError}
    const{data:organization,error:readError}=await supabase.from('organizations').select('*').eq('id',organizationId).single();if(readError)throw readError;
    await supabase.from('profiles').update({phone:d.phone||null,phone_e164:normalizePhone(d.phone)||null}).eq('id',user.id);
    await writeAudit({actorUserId:user.id,organizationId,action:'organization.created',objectType:'organization',objectId:organizationId,eventData:{type:d.organizationType,verification_status:'pending'}});
    const reviewUrl=`${publicEnv.appUrl}/admin`;
    const emails=adminEmails();
    if(emails.length){const who=esc(user.email||'New member'),name=esc(d.organizationName),place=esc([d.city,d.region,d.country].filter(Boolean).join(', '));await Promise.allSettled(emails.map(to=>sendEmail(to,`aGreen verification pending — ${d.organizationName}`,`<div style="font-family:Arial,sans-serif;line-height:1.55"><h2>Organization verification awaiting review</h2><p><strong>${name}</strong> has created an aGreen workspace and is pending verification.</p><p><strong>Submitted by:</strong> ${who}<br/><strong>Type:</strong> ${esc(d.organizationType)}<br/><strong>Location:</strong> ${place||'Not supplied'}</p><p><a href="${reviewUrl}">Open aGreen Operations</a> to review and approve, reject or suspend the organization.</p><p style="color:#666666">aGreen · Operations notification</p></div>`)))}
    await ensurePlatformRole(user.id,user.email);
    const isPlatformAdmin=!!user.email&&adminEmails().includes(user.email.toLowerCase());
    return NextResponse.json({ok:true,organization,redirectTo:isPlatformAdmin?'/admin':'/dashboard'});
  } catch(error){console.error('[onboarding] workspace creation failed',error);return NextResponse.json({error:'Could not create workspace. Please try again.'},{status:500})}
}
