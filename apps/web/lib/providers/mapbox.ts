export type GeocodeResult = { label:string; latitude:number; longitude:number };
export async function geocode(query:string):Promise<GeocodeResult|null>{
  const token=process.env.MAPBOX_ACCESS_TOKEN || process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  if(!token || !query.trim()) return null;
  const url=new URL(`https://api.mapbox.com/search/geocode/v6/forward`);
  url.searchParams.set('q',query);url.searchParams.set('access_token',token);url.searchParams.set('limit','1');url.searchParams.set('country','gh');
  const res=await fetch(url,{cache:'no-store'}); if(!res.ok) return null; const body=await res.json(); const feature=body.features?.[0]; if(!feature) return null;
  const coords=feature.geometry?.coordinates; if(!Array.isArray(coords)) return null;
  return { label:feature.properties?.full_address || feature.properties?.name || query, longitude:Number(coords[0]), latitude:Number(coords[1]) };
}
export function haversineKm(lat1:number,lon1:number,lat2:number,lon2:number){const R=6371;const dLat=(lat2-lat1)*Math.PI/180;const dLon=(lon2-lon1)*Math.PI/180;const a=Math.sin(dLat/2)**2+Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLon/2)**2;return R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));}
