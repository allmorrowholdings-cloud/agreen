'use client';
import { appPath } from "@/lib/app-path";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LocateFixed, UploadCloud } from 'lucide-react';
import { uploadListingImage } from '@/lib/client-uploads';
import { CountryRegionFields } from '@/components/forms/CountryRegionFields';

const rescueCats=['Tomato','Mango','Pepper','Pineapple','Plantain','Cassava','Yam','Fish','Vegetables','Fruit','Bread / prepared food','Other produce'];
const exchangeCats=['Agricultural by-product','Packaging','Textile','Wood','Plastic','Glass','Metal','Food-processing by-product','Construction surplus','Other reusable material'];
const currencies=[['GHS','Ghana cedi'],['NGN','Nigerian naira'],['KES','Kenyan shilling'],['ZAR','South African rand'],['RWF','Rwandan franc'],['ZMW','Zambian kwacha']];

export function ListingForm({kind}:{kind:'rescue'|'exchange'}){
  const[busy,setBusy]=useState(false);
  const[error,setError]=useState('');
  const[progress,setProgress]=useState('');
  const[coords,setCoords]=useState<{latitude:number;longitude:number}|null>(null);
  const router=useRouter();

  function locate(){
    navigator.geolocation?.getCurrentPosition(
      p=>setCoords({latitude:p.coords.latitude,longitude:p.coords.longitude}),
      ()=>setError('Location permission was not granted. Complete the location fields manually.')
    );
  }

  async function submit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();
    setBusy(true);setError('');setProgress('Validating listing…');
    let savedListingId:string|null=null;
    try{
      const form=new FormData(e.currentTarget);
      const files=form.getAll('images').filter((v):v is File=>v instanceof File&&v.size>0).slice(0,5);
      if(!files.length)throw new Error('Add at least one clear listing photo.');
      const submitter=(e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement|null;
      const publish=submitter?.value!=='draft';
      const payload:any=Object.fromEntries(form.entries());
      delete payload.images;
      payload.kind=kind;
      // Create as draft first so a public listing cannot exist without its required photo.
      payload.saveAsDraft=true;
      payload.negotiable=form.get('negotiable')==='true';
      if(coords){payload.latitude=coords.latitude;payload.longitude=coords.longitude}

      setProgress('Saving listing details…');
      const res=await fetch(appPath('/api/listings'),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)});
      const body=await res.json();
      if(!res.ok)throw new Error(body.error||'Could not create listing.');
      savedListingId=body.data.id;

      let completed=0;
      for(const file of files){
        setProgress(`Uploading photo ${completed+1} of ${files.length}…`);
        await uploadListingImage(body.data.id,file);
        completed++;
      }

      if(publish){
        setProgress('Publishing listing…');
        const publishRes=await fetch(appPath(`/api/listings/${body.data.id}`),{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({status:'active'})});
        const publishBody=await publishRes.json();
        if(!publishRes.ok)throw new Error(publishBody.error||'Listing details were saved, but publishing failed.');
      }

      setProgress(publish?'Published.':'Draft saved.');
      router.push(`/listings/${body.data.id}`);
      router.refresh();
    }catch(err){
      if(savedListingId){
        setProgress('Your listing was saved. Opening the listing so you can complete its photos or publication.');
        router.push(`/listings/${savedListingId}`);
        router.refresh();
        return;
      }
      setError(err instanceof Error?err.message:'Could not create listing.');
      setProgress('');
      setBusy(false);
    }
  }

  const cats=kind==='rescue'?rescueCats:exchangeCats;
  return <form className="form-card" onSubmit={submit}>
    <div className="form-section"><h3>Resource</h3><div className="form-grid">
      <div className="field-full"><label className="field-label">What is available?</label><input className="cq-input" name="title" required minLength={3} maxLength={140} placeholder={kind==='rescue'?'Fresh tomatoes':'Cocoa husks'}/></div>
      <div><label className="field-label">Category</label><select className="cq-select" name="category" required defaultValue=""><option value="" disabled>Select category</option>{cats.map(x=><option key={x}>{x}</option>)}</select></div>
      <div><label className="field-label">Subcategory / variety</label><input className="cq-input" name="subcategory" required minLength={2} maxLength={80} placeholder={kind==='rescue'?'Roma / local variety':'Material grade / specification'}/></div>
      <div><label className="field-label">Quantity</label><input className="cq-input" name="quantity" type="number" step="0.01" min="0.01" required/></div>
      <div><label className="field-label">Unit</label><select className="cq-select" name="unit" required defaultValue=""><option value="" disabled>Select unit</option><option value="kg">Kilograms</option><option value="tonnes">Tonnes</option><option value="crates">Crates</option><option value="bags">Bags</option><option value="pieces">Pieces</option><option value="litres">Litres</option></select></div>
      <div><label className="field-label">Condition</label><select className="cq-select" name="conditionGrade" required defaultValue=""><option value="" disabled>Select condition</option><option value="excellent">Excellent</option><option value="good">Good</option><option value="fair">Fair</option><option value="processing_only">Processing only</option><option value="unknown">Needs assessment</option></select></div>
      <div><label className="field-label">Asking price</label><input className="cq-input" name="askingPrice" type="number" step="0.01" min="0" required placeholder="0.00"/></div>
      <div><label className="field-label">Currency</label><select className="cq-select" name="currency" required defaultValue="GHS">{currencies.map(([code,label])=><option value={code} key={code}>{code} · {label}</option>)}</select></div>
      <div className="field-full"><label className="field-label">Condition / specification notes</label><textarea className="cq-textarea" name="conditionNotes" required minLength={10} maxLength={1200} placeholder="Handling, packaging, moisture, contamination, grade or any buyer-critical information."/></div>
    </div></div>

    <div className="form-section"><h3>Timing and availability</h3><div className="form-grid">
      {kind==='rescue'?<><div><label className="field-label">Harvested / prepared</label><input className="cq-input" name="harvestedAt" type="datetime-local" required/></div><div><label className="field-label">Latest useful date/time</label><input className="cq-input" name="expiresAt" type="datetime-local" required/></div></>:<><div><label className="field-label">Availability pattern</label><select className="cq-select" name="recurringFrequency" required defaultValue=""><option value="" disabled>Select pattern</option><option value="one_time">One-time</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="continuous">Continuous</option></select></div><div><label className="field-label">Contamination status</label><select className="cq-select" name="contaminationStatus" required defaultValue=""><option value="" disabled>Select status</option><option value="none_known">None known</option><option value="needs_review">Needs review</option><option value="declared">Declared / described in notes</option></select></div></>}
      <div><label className="field-label">Available from</label><input className="cq-input" name="availableAt" type="datetime-local" required/></div>
      <div><label className="field-label">Negotiable</label><select className="cq-select" name="negotiable" required defaultValue="true"><option value="true">Yes</option><option value="false">No</option></select></div>
    </div></div>

    <div className="form-section"><h3>Pickup location</h3><div className="form-grid">
      <CountryRegionFields/>
      <div><label className="field-label">City / town</label><input className="cq-input" name="city" required minLength={2} maxLength={100} placeholder="Accra"/></div>
      <div className="field-full"><label className="field-label">Pickup / resource location</label><div className="d-flex gap-2"><input className="cq-input" name="locationLabel" required minLength={2} maxLength={180} placeholder="Market, community, facility or pickup landmark"/><button className="btn cq-btn-outline" type="button" onClick={locate}><LocateFixed size={17}/>Use GPS</button></div>{coords&&<div className="input-help">GPS captured: {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}</div>}</div>
    </div></div>

    <div className="form-section"><h3>Photos</h3><div className="upload-zone"><UploadCloud size={22}/><div className="mt-2"><input name="images" type="file" accept="image/jpeg,image/png,image/webp" multiple required/></div><div className="input-help">At least 1 clear photo is required. Maximum 5 JPG, PNG or WEBP images.</div></div></div>
    {error&&<div className="form-error mt-3">{error}</div>}{progress&&<div className="form-progress mt-3">{progress}</div>}
    <div className="form-actions"><button className="btn cq-btn-outline" name="intent" value="draft" disabled={busy}>Save draft</button><button className="btn cq-btn-primary" name="intent" value="publish" disabled={busy}>{busy?'Working…':kind==='rescue'?'Create rescue listing':'Publish material'}</button></div>
  </form>
}
