import { createClient } from '@/lib/supabase/server';
import { ensurePlatformRole } from '@/lib/workspace';

export class ApiAuthError extends Error {
  status:number;
  constructor(message:string,status=401){super(message);this.status=status}
}

export async function requireApiUser(){
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user)throw new ApiAuthError('Unauthorized',401);
  return{user,supabase};
}

export async function requireApiWorkspace(){
  const{user,supabase}=await requireApiUser();
  const{data:membership}=await supabase.from('organization_members').select('role,organization_id,organization:organizations(*)').eq('user_id',user.id).order('created_at',{ascending:true}).limit(1).maybeSingle();
  if(!membership)throw new ApiAuthError('Organization workspace required.',409);
  return{user,supabase,membership:membership as any,organization:(membership as any).organization};
}

export async function requireApiStaff(allowedRoles:string[]=['admin','operator','finance']){
  const{user,supabase}=await requireApiUser();
  await ensurePlatformRole(user.id,user.email);
  const{data:profile}=await supabase.from('profiles').select('platform_role,platform_permissions').eq('id',user.id).maybeSingle();
  if(!profile||!allowedRoles.includes(profile.platform_role))throw new ApiAuthError('Platform staff access required.',403);
  return{user,supabase,profile};
}

export async function requireApiOrgRole(allowedRoles:string[]){
  const ctx=await requireApiWorkspace();
  if(!allowedRoles.includes(ctx.membership.role))throw new ApiAuthError('Your workspace role cannot perform this action.',403);
  return ctx;
}

export function apiError(e:unknown,fallback='Request failed'){
  const status=e instanceof ApiAuthError?e.status:500;
  return{status,message:e instanceof Error?e.message:fallback};
}
