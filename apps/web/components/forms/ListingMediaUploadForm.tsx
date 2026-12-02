'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { UploadCloud } from 'lucide-react';
import { uploadListingImage } from '@/lib/client-uploads';

export function ListingMediaUploadForm({listingId,remaining}:{listingId:string;remaining:number}){
  const[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
  const router=useRouter();
  if(remaining<=0)return <div className="input-help">Maximum of 5 listing photos reached.</div>;
  async function submit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy(true);setError('');setMessage('');
    const fd=new FormData(e.currentTarget);
    const files=fd.getAll('images').filter((v):v is File=>v instanceof File&&v.size>0).slice(0,remaining);
    if(!files.length){setError('Choose at least one image.');setBusy(false);return}
    let done=0;
    try{for(const file of files){await uploadListingImage(listingId,file);done++}setMessage(`${done} photo${done===1?'':'s'} added.`);e.currentTarget.reset();router.refresh()}
    catch(err){setError(`${done?`${done} uploaded. `:''}${err instanceof Error?err.message:'Upload failed.'}`)}
    setBusy(false);
  }
  return <form onSubmit={submit} className="form-stack"><div className="upload-zone compact"><UploadCloud size={19}/><input name="images" type="file" accept="image/jpeg,image/png,image/webp" multiple/><div className="input-help">Add up to {remaining} more photo{remaining===1?'':'s'}.</div></div>{error&&<div className="form-error">{error}</div>}{message&&<div className="form-success">{message}</div>}<button className="btn cq-btn-outline" disabled={busy}>{busy?'Uploading…':'Add photos'}</button></form>
}
