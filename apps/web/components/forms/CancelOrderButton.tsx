'use client';
import { appPath } from "@/lib/app-path";

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function CancelOrderButton({orderId}:{orderId:string}){
  const[busy,setBusy]=useState(false),[error,setError]=useState('');
  const router=useRouter();
  async function cancel(){
    if(!window.confirm('Cancel this unpaid order and return the resource to available supply?'))return;
    setBusy(true);setError('');
    const res=await fetch(appPath(`/api/orders/${orderId}/cancel`),{method:'POST'});
    const body=await res.json();
    if(!res.ok)setError(body.error||'Could not cancel order.');else router.refresh();
    setBusy(false);
  }
  return <div>{error&&<div className="form-error mb-2">{error}</div>}<button type="button" className="btn cq-btn-outline w-100" disabled={busy} onClick={cancel}>{busy?'Cancelling…':'Cancel unpaid order'}</button></div>
}
