import {NextResponse} from 'next/server';
import {createClient} from '@/lib/supabase/server';
import {createAdminClient} from '@/lib/supabase/admin';

export async function GET(){
  try{
    const supabase=await createClient();
    const {data:{user}}=await supabase.auth.getUser();
    if(!user)return NextResponse.json({error:'Unauthorized'},{status:401});
    const admin=createAdminClient();
    const {data:memberships}=await admin.from('organization_members').select('organization_id,role,organization:organizations(*)').eq('user_id',user.id);
    const orgIds=(memberships||[]).map((m:any)=>m.organization_id);
    const orgFilter=orgIds.flatMap((id:string)=>[`buyer_org_id.eq.${id}`,`supplier_org_id.eq.${id}`]).join(',');
    const profilePromise=admin.from('profiles').select('*').eq('id',user.id).maybeSingle();
    const listingsPromise=orgIds.length?admin.from('resource_listings').select('*').in('organization_id',orgIds):Promise.resolve({data:[]});
    const demandsPromise=orgIds.length?admin.from('demand_profiles').select('*').in('organization_id',orgIds):Promise.resolve({data:[]});
    const offersPromise=orgIds.length?admin.from('offers').select('*').or(orgFilter):Promise.resolve({data:[]});
    const ordersPromise=orgIds.length?admin.from('orders').select('*,shipment:shipments(*),payments(*),impact:impact_records(*),disputes(*)').or(orgFilter):Promise.resolve({data:[]});
    const notificationsPromise=admin.from('notifications').select('*').eq('user_id',user.id);
    const auditPromise=admin.from('audit_events').select('*').eq('actor_user_id',user.id);
    const [profile,listings,demands,offers,orders,notifications,audit]:any[]=await Promise.all([profilePromise,listingsPromise,demandsPromise,offersPromise,ordersPromise,notificationsPromise,auditPromise]);
    const payload={exported_at:new Date().toISOString(),account:{id:user.id,email:user.email,created_at:user.created_at},profile:profile.data,memberships,resources:listings.data||[],demand_profiles:demands.data||[],offers:offers.data||[],orders:orders.data||[],notifications:notifications.data||[],audit_events:audit.data||[]};
    return new NextResponse(JSON.stringify(payload,null,2),{headers:{'Content-Type':'application/json; charset=utf-8','Content-Disposition':`attachment; filename="aGreen-data-export-${new Date().toISOString().slice(0,10)}.json"`}});
  }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Could not export account data'},{status:500})}
}
