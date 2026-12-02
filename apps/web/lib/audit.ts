import { createAdminClient } from '@/lib/supabase/admin';
export async function writeAudit(input:{actorUserId?:string|null;organizationId?:string|null;action:string;objectType:string;objectId:string;eventData?:Record<string,unknown>}){
  if(!process.env.SUPABASE_SERVICE_ROLE_KEY) return;
  const admin=createAdminClient(); await admin.from('audit_events').insert({actor_user_id:input.actorUserId||null,organization_id:input.organizationId||null,action:input.action,object_type:input.objectType,object_id:input.objectId,event_data:input.eventData||{}});
}
