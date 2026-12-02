'use client';
import {useState} from 'react';
import {LocateFixed,MapPin,Check} from 'lucide-react';

export function TradeWasteLocationFields(){
  const[state,setState]=useState<'idle'|'loading'|'ready'|'error'>('idle');
  const[coords,setCoords]=useState<{lat:string;lng:string}|null>(null);
  function locate(){
    if(!navigator.geolocation){setState('error');return}
    setState('loading');
    navigator.geolocation.getCurrentPosition(
      p=>{setCoords({lat:String(p.coords.latitude),lng:String(p.coords.longitude)});setState('ready')},
      ()=>setState('error'),
      {enableHighAccuracy:true,timeout:12000,maximumAge:60000}
    );
  }
  return <>
    <input type="hidden" name="latitude" value={coords?.lat||''}/>
    <input type="hidden" name="longitude" value={coords?.lng||''}/>
    <button type="button" className={`trade-location-btn ${state==='ready'?'is-ready':''}`} onClick={locate} disabled={state==='loading'}>
      {state==='ready'?<Check size={18}/>:<LocateFixed size={18}/>}<span>{state==='loading'?'Locating…':state==='ready'?'Location shared':'Share live location'}</span>
    </button>
    {state==='error'&&<p className="trade-location-note"><MapPin size={14}/>Location permission was not available. Add your pickup address below instead.</p>}
  </>;
}
