import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { ensurePlatformRole, getWorkspaceContext } from '@/lib/workspace';
import { isPlatformStaff } from '@/lib/platform-access';
import { safeNextPath } from '@/lib/navigation';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Opening workspace' };

const workspaceRoots = new Set([
  '/dashboard','/listings','/matches','/demand','/orders','/move','/impact','/organization','/settings','/notifications','/rescue','/exchange','/trade-waste','/city','/collector','/events','/hubs','/infrastructure','/learn','/missions','/producer','/trace-center','/wallet'
]);

function firstSegment(pathname:string){
  const parts=pathname.split('/').filter(Boolean);
  return parts.length?`/${parts[0]}`:'/';
}

async function validatedDeepLink(next:string, userId:string, organizationId:string|null, staff:boolean){
  if(!next || next==='/entry' || next.startsWith('/entry?')) return null;
  let url:URL;
  try{url=new URL(next,'http://cirquvo.local');}catch{return null;}
  const path=url.pathname;

  if(path==='/admin' || path.startsWith('/admin/')) return staff?`${path}${url.search}`:null;
  if(!organizationId) return null;

  // Static workspace destinations are safe once the user has a valid membership.
  const root=firstSegment(path);
  if(workspaceRoots.has(root) && path.split('/').filter(Boolean).length===1) return `${path}${url.search}`;

  if(path==='/exchange/new' || path==='/rescue/new') return path;
  if(!process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  const admin=createAdminClient();

  const offerMatch=path.match(/^\/orders\/offers\/([0-9a-f-]{36})$/i);
  if(offerMatch){
    const{data}=await admin.from('offers').select('id,supplier_org_id').eq('id',offerMatch[1]).maybeSingle();
    return data?.supplier_org_id===organizationId?path:null;
  }

  const orderMatch=path.match(/^\/orders\/([0-9a-f-]{36})$/i);
  if(orderMatch){
    const{data}=await admin.from('orders').select('id,supplier_org_id,buyer_org_id').eq('id',orderMatch[1]).maybeSingle();
    return data && (data.supplier_org_id===organizationId || data.buyer_org_id===organizationId)?path:null;
  }

  const listingMatch=path.match(/^\/listings\/([0-9a-f-]{36})$/i);
  if(listingMatch){
    const{data}=await admin.from('resource_listings').select('id,organization_id').eq('id',listingMatch[1]).maybeSingle();
    return data?.organization_id===organizationId?path:null;
  }

  return null;
}

export default async function EntryPage({searchParams}:{searchParams:Promise<{next?:string}>}) {
  const params=await searchParams;
  const ctx = await getWorkspaceContext({ requireOrganization: false });
  await ensurePlatformRole(ctx.user.id, ctx.user.email);

  const supabase = await createClient();
  const profileClient=process.env.SUPABASE_SERVICE_ROLE_KEY?createAdminClient():supabase;
  const { data: profile } = await profileClient
    .from('profiles')
    .select('platform_role, platform_permissions')
    .eq('id', ctx.user.id)
    .maybeSingle();

  const staff=isPlatformStaff(profile);
  const organizationId=(ctx.membership as any)?.organization?.id||null;
  const requested=safeNextPath(params.next,'');
  if(requested){
    const target=await validatedDeepLink(requested,ctx.user.id,organizationId,staff);
    if(target)redirect(target);
  }

  if (staff) redirect('/admin');
  if (organizationId) redirect('/dashboard?workspace=1');
  redirect('/onboarding');
}
