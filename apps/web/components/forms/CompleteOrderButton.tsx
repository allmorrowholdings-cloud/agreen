'use client';
import { appPath } from "@/lib/app-path";
import{useState}from'react';import{useRouter}from'next/navigation';
export function CompleteOrderButton({orderId}:{orderId:string}){const[busy,setBusy]=useState(false);const router=useRouter();async function go(){if(!confirm('Confirm this order is complete and create its aGreen Impact record?'))return;setBusy(true);const res=await fetch(appPath(`/api/orders/${orderId}/complete`),{method:'POST'});const b=await res.json();if(!res.ok)alert(b.error||'Could not complete order.');else router.refresh();setBusy(false)}return <button className="btn cq-btn-primary" disabled={busy}>{busy?'Completing…':'Confirm completed'}</button>}
