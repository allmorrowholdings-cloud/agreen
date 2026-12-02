'use client';
import { appPath } from "@/lib/app-path";
import{useState}from'react';import{useRouter}from'next/navigation';
export function QuoteDecisionButton({quoteId,label='Accept quote'}:{quoteId:string;label?:string}){const[busy,setBusy]=useState(false);const router=useRouter();async function go(){setBusy(true);const res=await fetch(appPath(`/api/logistics/quotes/${quoteId}/accept`),{method:'POST'});const body=await res.json();if(!res.ok)alert(body.error||'Could not accept quote.');else{router.refresh()}setBusy(false)}return <button className="btn cq-btn-primary btn-sm" disabled={busy} onClick={go}>{busy?'Accepting…':label}</button>}
