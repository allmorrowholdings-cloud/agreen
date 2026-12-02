'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { uploadShipmentProof } from '@/lib/client-uploads';

export function ProofUploadForm({orderId,proofType}:{orderId:string;proofType:'pickup'|'delivery'}){
  const[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
  const router=useRouter();
  async function submit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy(true);setError('');setMessage('');
    const fd=new FormData(e.currentTarget);const file=fd.get('proof');
    if(!(file instanceof File)||!file.size){setError('Choose a proof file.');setBusy(false);return}
    try{await uploadShipmentProof(orderId,proofType,file);setMessage(`${proofType==='pickup'?'Pickup':'Delivery'} proof recorded.`);e.currentTarget.reset();router.refresh()}
    catch(err){setError(err instanceof Error?err.message:'Could not upload proof.')}
    setBusy(false);
  }
  return <form className="proof-form" onSubmit={submit}><strong>{proofType==='pickup'?'Pickup proof':'Delivery proof'}</strong><p className="small text-muted">JPG, PNG, WEBP or PDF. Uploaded directly to private transaction storage.</p><input className="form-control form-control-sm" name="proof" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required/>{error&&<div className="form-error mt-2">{error}</div>}{message&&<div className="form-success mt-2">{message}</div>}<button className="btn cq-btn-outline btn-sm mt-2" disabled={busy}>{busy?'Uploading…':'Upload proof'}</button></form>
}
