import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { recomputeMatchesForListing } from '@/lib/matching';
import { timingSafeTextEqual } from '@/lib/security';

export async function GET(req:Request){
  const secret=req.headers.get('authorization')?.replace(/^Bearer\s+/i,'')||new URL(req.url).searchParams.get('secret');
  if(!timingSafeTextEqual(secret,process.env.CRON_SECRET))return NextResponse.json({error:'Unauthorized'},{status:401});
  try{
    const admin=createAdminClient();
    const now=new Date().toISOString();
    const [{count:expiredOffers},{count:expiredListings},{count:expiredMatches}]=await Promise.all([
      admin.from('offers').update({status:'expired'},{count:'exact'}).eq('status','pending').lt('expires_at',now),
      admin.from('resource_listings').update({status:'expired'},{count:'exact'}).in('status',['active','matched']).lt('expires_at',now),
      admin.from('matches').update({status:'expired'},{count:'exact'}).in('status',['suggested','viewed']).lt('expires_at',now)
    ]);
    const {data:listings,error}=await admin.from('resource_listings').select('id').in('status',['active','matched']).order('updated_at',{ascending:true}).limit(100);
    if(error)throw error;
    let processed=0;
    for(const listing of listings||[]){await recomputeMatchesForListing(listing.id);processed++}
    return NextResponse.json({ok:true,processed,expired:{offers:expiredOffers||0,listings:expiredListings||0,matches:expiredMatches||0},at:now});
  }catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Match refresh failed'},{status:500})}
}
