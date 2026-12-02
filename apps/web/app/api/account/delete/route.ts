import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function DELETE(req:Request){
  try{
    const supabase=await createClient();
    const {data:{user}}=await supabase.auth.getUser();
    if(!user)return NextResponse.json({error:'Unauthorized'},{status:401});
    const body=await req.json().catch(()=>({}));
    if(!['DELETE aGreen ACCOUNT', 'DELETE CIRQUVO ACCOUNT'].includes(body.confirm))return NextResponse.json({error:'Confirmation phrase does not match.'},{status:400});
    const admin=createAdminClient();
    const {data:owned}=await admin.from('organizations').select('id,name').eq('created_by',user.id);
    for(const org of owned||[]){
      const {data:others}=await admin.from('organization_members').select('user_id,role').eq('organization_id',org.id).neq('user_id',user.id).order('created_at').limit(1);
      if(others?.length){
        await admin.from('organization_members').update({role:'owner'}).eq('organization_id',org.id).eq('user_id',others[0].user_id);
        await admin.from('organizations').update({created_by:others[0].user_id}).eq('id',org.id);
        continue;
      }
      const [{count:supplierOrders},{count:buyerOrders}]=await Promise.all([
        admin.from('orders').select('*',{count:'exact',head:true}).eq('supplier_org_id',org.id),
        admin.from('orders').select('*',{count:'exact',head:true}).eq('buyer_org_id',org.id)
      ]);
      if((supplierOrders||0)+(buyerOrders||0)>0){
        return NextResponse.json({error:`${org.name} has transaction records that must be retained. Add another workspace member before deleting your account so ownership can be transferred.`},{status:409});
      }
      await admin.from('organizations').delete().eq('id',org.id);
    }
    const {error}=await admin.auth.admin.deleteUser(user.id);
    if(error)throw error;
    return NextResponse.json({ok:true});
  }catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Could not delete account'},{status:500})}
}
