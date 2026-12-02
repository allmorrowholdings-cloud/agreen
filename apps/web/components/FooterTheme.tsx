'use client';
import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
export function FooterTheme(){
 const [dark,setDark]=useState(false);
 useEffect(()=>{setDark(document.documentElement.dataset.theme==='dark')},[]);
 function toggle(){const next=document.documentElement.dataset.theme!=='dark';const theme=next?'dark':'light';document.documentElement.dataset.theme=theme;document.documentElement.dataset.bsTheme=theme;try{localStorage.setItem('agreen.theme',theme)}catch{}setDark(next)}
 return <button type="button" onClick={toggle} aria-pressed={dark}>{dark?<Sun size={18}/>:<Moon size={18}/>} {dark?'Light mode':'Dark mode'}</button>;
}
