'use client';
import { appPath } from "@/lib/app-path";

import {useState} from 'react';
import {useRouter} from 'next/navigation';

export function SettlementAction({id,status}:{id:string;status:string}){
  const[busy,setBusy]=useState(false);const[error,setError]=useState('');const router=useRouter();
  async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError('');const fd=new FormData(e.currentTarget);const payload={settlementId:id,status:fd.get('status'),payoutProvider:fd.get('payoutProvider'),payoutReference:fd.get('payoutReference'),note:fd.get('note')};const res=await fetch(appPath('/api/admin/settlements'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});const body=await res.json();if(!res.ok)setError(body.error||'Settlement update failed.');else router.refresh();setBusy(false)}
  return <form className="settlement-action" onSubmit={submit}>{error&&<div className="form-error mb-2">{error}</div>}<div className="d-flex gap-2 flex-wrap"><select className="cq-select cq-select-sm" name="status" defaultValue={status==='paid'?'paid':status}><option value="ready">Ready</option><option value="processing">Start Paystack payout</option>{status==='paid'&&<option value="paid" disabled>Paid · provider confirmed</option>}<option value="on_hold">On hold</option><option value="failed">Failed / retryable</option><option value="refunded">Refunded</option></select><input className="cq-input cq-input-sm" name="payoutReference" placeholder="Refund/external reference"/><input className="cq-input cq-input-sm" name="note" placeholder="Internal note"/><button className="btn cq-btn-primary btn-sm" disabled={busy||status==='paid'}>{busy?'Processing…':status==='paid'?'Provider confirmed':'Apply action'}</button></div></form>
}
