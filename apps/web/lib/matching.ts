import { createAdminClient } from '@/lib/supabase/admin';
import { haversineKm } from '@/lib/providers/mapbox';
import { matchScore, rescueWindow } from '@/lib/intelligence';
import { notifyUser } from '@/lib/notify';

export async function recomputeMatchesForListing(listingId:string){
  if(!process.env.SUPABASE_SERVICE_ROLE_KEY) return {created:0};
  const admin=createAdminClient();
  const {data:listing,error}=await admin.from('resource_listings').select('*,organization:organizations(verification_status)').eq('id',listingId).single(); if(error||!listing||(listing as any).organization?.verification_status!=='verified') return {created:0};
  const {data:demands}=await admin.from('demand_profiles').select('*,organization:organizations(verification_status)').eq('active',true).neq('organization_id',listing.organization_id);
  let urgency=.35;
  if(listing.kind==='rescue'){
    const baseTime=listing.harvested_at||listing.available_at||listing.created_at; const hours=Math.max(0,(Date.now()-new Date(baseTime).getTime())/3600000);
    const rw=await rescueWindow({category:listing.category,hoursSinceHarvest:hours,conditionScore:gradeScore(listing.condition_grade)}); urgency=Number(rw.urgency_score||.35);
    await admin.from('resource_listings').update({rescue_window_hours:rw.estimated_hours_remaining,urgency_score:urgency,urgency_band:rw.urgency_band}).eq('id',listingId);
  }
  let created=0;
  for(const d of demands||[]){
    if((d as any).organization?.verification_status!=='verified') continue;
    if(d.kind!=='all' && d.kind!==listing.kind) continue;
    if(d.category.toLowerCase()!==listing.category.toLowerCase() && d.category!=='Any') continue;
    const qtyFit=quantityFit(Number(listing.quantity),Number(d.min_quantity||0),Number(d.max_quantity||listing.quantity)); if(qtyFit<.2) continue;
    const price=Number(listing.asking_price||0); const priceFit=price===0?1:rangeFit(price,Number(d.min_price||0),Number(d.max_price||price));
    const distance=(listing.latitude!=null&&listing.longitude!=null&&d.latitude!=null&&d.longitude!=null)?haversineKm(Number(listing.latitude),Number(listing.longitude),Number(d.latitude),Number(d.longitude)):Math.min(Number(d.radius_km||150)*.5,75);
    if(distance>Number(d.radius_km||150)) continue;
    const scored=await matchScore({distanceKm:distance,quantityFit:qtyFit,priceFit,buyerReliability:.78,pickupCapacity:.72,urgency});
    if(scored.score<42) continue;
    const explanation=`${Math.round(qtyFit*100)}% quantity fit · ${Math.round(priceFit*100)}% price fit · ${Math.round(distance)} km estimated distance`;
    const {data:match,error:matchError}=await admin.from('matches').upsert({listing_id:listingId,demand_profile_id:d.id,buyer_org_id:d.organization_id,score:scored.score,components:scored.components,explanation,status:'suggested',expires_at:listing.expires_at||new Date(Date.now()+72*3600000).toISOString()},{onConflict:'listing_id,demand_profile_id'}).select('id').single();
    if(!matchError&&match){created++; const {data:members}=await admin.from('organization_members').select('user_id').eq('organization_id',d.organization_id); for(const m of members||[]) await notifyUser(m.user_id,'New aGreen match',`${listing.title} matches your demand at ${scored.score}%.`,{match_id:match.id,listing_id:listingId});}
  }
  return {created};
}
function gradeScore(g:string){return ({excellent:.95,good:.82,fair:.65,processing_only:.5,unknown:.72} as Record<string,number>)[g]||.72;}
function quantityFit(q:number,min:number,max:number){if(q>=min&&q<=max)return 1;if(q<min)return Math.max(.1,q/Math.max(min,1));return Math.max(.1,max/q);}
function rangeFit(v:number,min:number,max:number){if((!min||v>=min)&&(!max||v<=max))return 1;if(max&&v>max)return Math.max(.1,max/v);if(min&&v<min)return Math.max(.1,v/min);return .7;}
