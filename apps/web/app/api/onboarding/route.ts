import { publicEnv } from '@/lib/env';
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { onboardingSchema } from '@/lib/validation';
import { geocode } from '@/lib/providers/mapbox';
import { regionsFor } from '@/lib/locations';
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

    if(!regionsFor(d.country).includes(d.region)){
      return NextResponse.json({
        error:'Select a valid country and region.'
      },{status:400});
    }

    const slugBase=d.organizationName.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,70)||'organization';
    const slug=`${slugBase}-${crypto.randomUUID().slice(0,6)}`,organizationId=crypto.randomUUID();
    const geo=d.city?await geocode([d.city,d.region,d.country].filter(Boolean).join(', ')):null;

    const {data:created,error:creationError}
      = await supabase.rpc('agreen_create_workspace',{
        p_id:organizationId,
        p_name:d.organizationName,
        p_slug:slug,
        p_type:d.organizationType,
        p_role:d.role,
        p_phone:d.phone||null,
        p_city:d.city||null,
        p_region:d.region||null,
        p_country:d.country,
        p_latitude:geo?.latitude??null,
        p_longitude:geo?.longitude??null
      });

    if(creationError) throw creationError;

    if(created?.existing){
      return NextResponse.json({
        ok:true,
        existing:true,
        redirectTo:'/entry'
      });
    }

    if(created?.organizationId!==organizationId){
      throw new Error('Workspace creation was not confirmed.');
    }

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
