import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import type { WorkspaceContext } from '@/lib/types';

const resolveWorkspaceContext=cache(async(requireOrganization:boolean):Promise<WorkspaceContext>=>{
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user)redirect('/signin');
  const dataClient=process.env.SUPABASE_SERVICE_ROLE_KEY?createAdminClient():supabase;
  const[{data:profile},{data:membershipRow,error:membershipError}]=await Promise.all([
    dataClient.from('profiles').select('*').eq('id',user.id).maybeSingle(),
    dataClient.from('organization_members').select('role, organization_id, organization:organizations(*)').eq('user_id',user.id).order('created_at',{ascending:true}).limit(1).maybeSingle()
  ]);
  if(membershipError){
    console.error('workspace membership',membershipError.message);
    throw new Error('Unable to load workspace membership. Please try again.');
  }
  const membership=membershipRow&&(membershipRow as any).organization?membershipRow:null;
  if(requireOrganization&&!membership)redirect('/onboarding');
  return{user,profile:profile||null,membership:(membership as any)||null};
});

export async function getWorkspaceContext(options:{requireOrganization?:boolean}={}){return resolveWorkspaceContext(options.requireOrganization!==false)}

export function adminEmails(){return[process.env.PLATFORM_ADMIN_EMAILS,process.env.PLATFORM_ADMIN_EMAIL].filter(Boolean).join(',').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean)}
export async function ensurePlatformRole(userId:string,email?:string|null){if(!email||!adminEmails().includes(email.toLowerCase())||!process.env.SUPABASE_SERVICE_ROLE_KEY)return;const admin=createAdminClient();await admin.from('profiles').update({platform_role:'admin'}).eq('id',userId).neq('platform_role','admin')}
export async function requirePlatformAdmin(){const context=await getWorkspaceContext({requireOrganization:false});await ensurePlatformRole(context.user.id,context.user.email);const client=process.env.SUPABASE_SERVICE_ROLE_KEY?createAdminClient():await createClient();const{data:profile}=await client.from('profiles').select('*').eq('id',context.user.id).single();if(!profile||!['admin','operator','finance'].includes(profile.platform_role))redirect('/dashboard');return{...context,profile}}
export async function requirePlatformRoles(roles:string[]){const context=await getWorkspaceContext({requireOrganization:false});await ensurePlatformRole(context.user.id,context.user.email);const client=process.env.SUPABASE_SERVICE_ROLE_KEY?createAdminClient():await createClient();const{data:profile}=await client.from('profiles').select('*').eq('id',context.user.id).single();if(!profile||!roles.includes(profile.platform_role))redirect('/dashboard');return{...context,profile}}
export async function requirePlatformStaff(){const context=await getWorkspaceContext({requireOrganization:false});await ensurePlatformRole(context.user.id,context.user.email);const client=process.env.SUPABASE_SERVICE_ROLE_KEY?createAdminClient():await createClient();const{data:profile}=await client.from('profiles').select('*').eq('id',context.user.id).maybeSingle();const{isPlatformStaff}=await import('@/lib/platform-access');if(!profile||!isPlatformStaff(profile))redirect('/dashboard');return{...context,profile}}
export async function requirePlatformPermission(permission:import('@/lib/platform-access').PlatformPermission){const context=await requirePlatformStaff();const{canPlatform}=await import('@/lib/platform-access');if(!canPlatform(context.profile,permission))redirect('/admin');return context}
