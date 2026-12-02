'use client';
import { appPath } from "@/lib/app-path";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Building2, Check, LoaderCircle, MapPin, Phone } from 'lucide-react';
import { CountryRegionFields } from '@/components/forms/CountryRegionFields';

export function OnboardingForm({ fullName }: { fullName?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (busy) return; setBusy(true); setError('');
    try {
      const data=Object.fromEntries(new FormData(e.currentTarget).entries());
      const res=await fetch(appPath('/api/onboarding'),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)});
      const body=await res.json().catch(()=>({}));
      if(!res.ok){setError(body.error||'Could not create workspace.');setBusy(false);return;}
      router.replace(body.redirectTo||'/dashboard'); router.refresh();
    } catch {setError('We could not reach aGreen. Check your connection and try again.');setBusy(false)}
  }
  return <form className="onboarding-form" onSubmit={submit}>
    <div className="onboarding-form-section"><div className="onboarding-section-title"><span className="onboarding-section-icon"><Building2 size={17}/></span><strong>Organization</strong></div>
      <div className="onboarding-form-grid">
        <div className="field-full"><label className="field-label" htmlFor="organizationName">Organization name</label><input id="organizationName" className="cq-input onboarding-input" name="organizationName" required autoComplete="organization" placeholder="e.g. Volta Fresh Cooperative"/></div>
        <div><label className="field-label" htmlFor="organizationType">Organization type</label><select id="organizationType" className="cq-select onboarding-input" name="organizationType" defaultValue="supplier"><option value="supplier">Supplier / farm</option><option value="buyer">Buyer</option><option value="processor">Processor</option><option value="logistics">Logistics partner</option><option value="enterprise">Enterprise</option><option value="mixed">Multiple roles</option></select></div>
        <div><label className="field-label" htmlFor="role">Your primary role</label><select id="role" className="cq-select onboarding-input" name="role" defaultValue="owner"><option value="owner">Owner / founder</option><option value="supplier">Supplier</option><option value="buyer">Buyer / procurement</option><option value="logistics">Logistics</option><option value="enterprise_member">Enterprise team</option></select></div>
      </div>
    </div>
    <div className="onboarding-form-section"><div className="onboarding-section-title"><span className="onboarding-section-icon"><MapPin size={17}/></span><strong>Contact & location</strong></div>
      <div className="onboarding-form-grid">
        <div><label className="field-label" htmlFor="phone">Phone <span>optional</span></label><div className="onboarding-input-wrap"><Phone size={15}/><input id="phone" className="cq-input onboarding-input with-icon" name="phone" inputMode="tel" autoComplete="tel" placeholder="+233 24 000 0000"/></div></div>
        <div><label className="field-label" htmlFor="city">City / town</label><input id="city" className="cq-input onboarding-input" name="city" autoComplete="address-level2" placeholder="e.g. Techiman"/></div>
        <CountryRegionFields inputClass="cq-select onboarding-input"/>
      </div>
    </div>
    {error&&<div className="form-error onboarding-error" role="alert">{error}</div>}
    <div className="onboarding-form-actions"><div className="onboarding-secure-note"><Check size={14}/>Signed in{fullName?` as ${fullName}`:''}</div><button className="btn cq-btn-primary onboarding-submit" disabled={busy} type="submit">{busy?<><LoaderCircle className="onboarding-spinner" size={18}/>Creating workspace…</>:<>Enter aGreen <ArrowRight size={17}/></>}</button></div>
  </form>;
}
