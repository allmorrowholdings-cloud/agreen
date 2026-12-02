
import { appPath } from "@/lib/app-path";
import {NextResponse} from 'next/server';
import {createClient} from '@/lib/supabase/server';
import {createAdminClient} from '@/lib/supabase/admin';
import {notificationDestination} from '@/lib/notification-destination';

async function safeDestination(destination:string|null,userId:string){
  if(!destination)return '/notifications';
  const admin=createAdminClient();
  const{data:membership}=await admin.from('organization_members').select('organization_id').eq('user_id',userId).limit(1).maybeSingle();
  const orgId=membership?.organization_id;
  if(!orgId)return '/notifications?missing=1';
  let m=destination.match(/^\/orders\/offers\/([0-9a-f-]+)$/i);
  if(m){const{data:r}=await admin.from('offers').select('id,buyer_org_id,supplier_org_id').eq('id',m[1]).maybeSingle();return r&&(r.buyer_org_id===orgId||r.supplier_org_id===orgId)?destination:'/notifications?missing=1'}
  m=destination.match(/^\/orders\/([0-9a-f-]+)$/i);
  if(m){const{data:r}=await admin.from('orders').select('id,buyer_org_id,supplier_org_id').eq('id',m[1]).maybeSingle();return r&&(r.buyer_org_id===orgId||r.supplier_org_id===orgId)?destination:'/notifications?missing=1'}
  m=destination.match(/^\/listings\/([0-9a-f-]+)$/i);
  if(m){const{data:r}=await admin.from('resource_listings').select('id,organization_id,status').eq('id',m[1]).maybeSingle();return r&&(r.organization_id===orgId||r.status==='published')?destination:'/notifications?missing=1'}
  const known=['/matches','/orders','/listings','/move','/wallet','/impact','/trade-waste','/rescue','/exchange'];
  return known.some(p=>destination===p||destination.startsWith(`${p}?`))?destination:'/notifications?missing=1';
}

export async function GET(request:Request){
  const supabase=await createClient();const{data:{user}}=await supabase.auth.getUser();
  if(!user)return NextResponse.redirect(new URL(appPath('/signin'),request.url));
  const id=new URL(request.url).searchParams.get('id');if(!id)return NextResponse.redirect(new URL(appPath('/notifications'),request.url));
  const admin=createAdminClient();const{data:notification}=await admin.from('notifications').select('id,data,read_at').eq('id',id).eq('user_id',user.id).maybeSingle();
  if(!notification)return NextResponse.redirect(new URL(appPath('/notifications?missing=1'),request.url));
  if(!notification.read_at)await admin.from('notifications').update({read_at:new Date().toISOString()}).eq('id',notification.id).eq('user_id',user.id);
  const destination=await safeDestination(notificationDestination(notification.data),user.id);
  return NextResponse.redirect(new URL(appPath(destination),request.url));
}
