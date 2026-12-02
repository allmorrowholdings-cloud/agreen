'use client';
import { appPath } from "@/lib/app-path";

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {CountryRegionFields} from '@/components/forms/CountryRegionFields';

const currencies=[['GHS','Ghana cedi'],['NGN','Nigerian naira'],['KES','Kenyan shilling'],['ZAR','South African rand'],['RWF','Rwandan franc'],['ZMW','Zambian kwacha']];

export function ListingEditForm({listing,locked=false}:{listing:any;locked?:boolean}){
  const[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
  const router=useRouter();
  async function submit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy(true);setMessage('');setError('');
    const fd=new FormData(e.currentTarget);
    const payload={
      title:fd.get('title'),category:fd.get('category'),subcategory:fd.get('subcategory'),quantity:fd.get('quantity'),unit:fd.get('unit'),
      condition_grade:fd.get('condition_grade'),condition_notes:fd.get('condition_notes'),asking_price:fd.get('asking_price'),currency:fd.get('currency'),
      harvested_at:fd.get('harvested_at'),available_at:fd.get('available_at'),expires_at:fd.get('expires_at'),negotiable:fd.get('negotiable')==='true',
      recurring_frequency:fd.get('recurring_frequency'),contamination_status:fd.get('contamination_status'),
      country:fd.get('country'),region:fd.get('region'),city:fd.get('city'),location_label:fd.get('location_label')
    };
    const r=await fetch(appPath(`/api/listings/${listing.id}`),{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify(payload)});
    const b=await r.json();
    if(!r.ok)setError(b.error||'Could not update listing.');else{setMessage(listing.status==='suspended'?'Changes saved. This listing remains suspended until aGreen reviews it.':'Listing updated.');router.refresh()}
    setBusy(false);
  }
  const local=(v:any)=>v?new Date(v).toISOString().slice(0,16):'';
  if(locked)return <div className="form-note">Editing is disabled because this listing already has an order. Commercial listing details are locked once a transaction record exists.</div>;
  return <form className="form-stack" onSubmit={submit}>
    {error&&<div className="form-error">{error}</div>}{message&&<div className="form-success">{message}</div>}
    <div className="form-grid">
      <div className="field-full"><label className="field-label">Listing title</label><input className="cq-input" name="title" defaultValue={listing.title} required minLength={3} maxLength={140}/></div>
      <div><label className="field-label">Category</label><input className="cq-input" name="category" defaultValue={listing.category} required minLength={2} maxLength={80}/></div>
      <div><label className="field-label">Subcategory / variety</label><input className="cq-input" name="subcategory" defaultValue={listing.subcategory||''} required minLength={2} maxLength={80}/></div>
      <div><label className="field-label">Quantity</label><input className="cq-input" name="quantity" type="number" step="0.01" min="0.01" defaultValue={listing.quantity} required/></div>
      <div><label className="field-label">Unit</label><input className="cq-input" name="unit" defaultValue={listing.unit} required maxLength={30}/></div>
      <div><label className="field-label">Condition</label><select className="cq-select" name="condition_grade" defaultValue={listing.condition_grade} required><option value="excellent">Excellent</option><option value="good">Good</option><option value="fair">Fair</option><option value="processing_only">Processing only</option><option value="unknown">Needs assessment</option></select></div>
      <div><label className="field-label">Asking price</label><input className="cq-input" name="asking_price" type="number" min="0" step="0.01" defaultValue={listing.asking_price??''} required/></div>
      <div><label className="field-label">Currency</label><select className="cq-select" name="currency" defaultValue={listing.currency||'GHS'} required>{currencies.map(([code,label])=><option key={code} value={code}>{code} · {label}</option>)}</select></div>
      <div className="field-full"><label className="field-label">Condition / specification notes</label><textarea className="cq-textarea" name="condition_notes" defaultValue={listing.condition_notes||''} required minLength={10} maxLength={1200}/></div>
      {listing.kind==='rescue'&&<><div><label className="field-label">Harvested / prepared</label><input className="cq-input" name="harvested_at" type="datetime-local" defaultValue={local(listing.harvested_at)} required/></div><div><label className="field-label">Latest useful date/time</label><input className="cq-input" name="expires_at" type="datetime-local" defaultValue={local(listing.expires_at)} required/></div></>}
      {listing.kind!=='rescue'&&<><div><label className="field-label">Availability pattern</label><select className="cq-select" name="recurring_frequency" defaultValue={listing.recurring_frequency||'one_time'} required><option value="one_time">One-time</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="continuous">Continuous</option></select></div><div><label className="field-label">Contamination status</label><select className="cq-select" name="contamination_status" defaultValue={listing.contamination_status||'none_known'} required><option value="none_known">None known</option><option value="needs_review">Needs review</option><option value="declared">Declared / described in notes</option></select></div></>}
      <div><label className="field-label">Available from</label><input className="cq-input" name="available_at" type="datetime-local" defaultValue={local(listing.available_at)} required/></div>
      <div><label className="field-label">Negotiable</label><select className="cq-select" name="negotiable" defaultValue={listing.negotiable?'true':'false'} required><option value="true">Yes</option><option value="false">No</option></select></div>
      <CountryRegionFields defaultCountry={listing.country||'Ghana'} defaultRegion={listing.region||''}/>
      <div><label className="field-label">City / town</label><input className="cq-input" name="city" defaultValue={listing.city||''} required minLength={2} maxLength={100}/></div>
      <div className="field-full"><label className="field-label">Pickup / resource location</label><input className="cq-input" name="location_label" defaultValue={listing.location_label||''} required minLength={2} maxLength={180}/></div>
    </div>
    <button className="btn cq-btn-primary" disabled={busy}>{busy?'Saving…':'Save listing details'}</button>
  </form>
}
