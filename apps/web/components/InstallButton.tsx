'use client';
import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
type InstallEvent = Event & { prompt:()=>Promise<void>; userChoice:Promise<{outcome:string}> };
export function InstallButton(){
 const [prompt,setPrompt]=useState<InstallEvent|null>(null);
 const [installed,setInstalled]=useState(false);
 const [help,setHelp]=useState(false);
 useEffect(()=>{const media=matchMedia('(display-mode: standalone), (display-mode: fullscreen)'); const sync=()=>setInstalled(media.matches||(navigator as Navigator & {standalone?:boolean}).standalone===true);const capture=(e:Event)=>{e.preventDefault();setPrompt(e as InstallEvent)};const done=()=>{setInstalled(true);setPrompt(null);setHelp(false)};sync();media.addEventListener('change',sync);window.addEventListener('beforeinstallprompt',capture);window.addEventListener('appinstalled',done);return()=>{media.removeEventListener('change',sync);window.removeEventListener('beforeinstallprompt',capture);window.removeEventListener('appinstalled',done)}},[]);
 async function install(){if(!prompt){setHelp(v=>!v);return}try{await prompt.prompt();const choice=await prompt.userChoice;if(choice.outcome==='accepted')setHelp(false);else setHelp(true)}catch{setHelp(true)}finally{setPrompt(null)}}
 if(installed)return null;
 return <><button type="button" className="btn cq-btn-outline ag-install-button" onClick={install} aria-expanded={help}><Download size={18} aria-hidden="true"/> Install app</button>{help&&<div className="ag-install-help" role="status"><p>On Android or desktop, open your browser menu and choose Install app or Add to home screen if available. On iPhone or iPad, open Safari, tap Share, then Add to Home Screen. If installation is unavailable, continue using the website.</p><button type="button" onClick={()=>setHelp(false)}>Close</button></div>}</>;
}
