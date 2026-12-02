'use client';
import { useState } from 'react';
import { SUPPORTED_COUNTRIES, regionsFor } from '@/lib/locations';

export function CountryRegionFields({defaultCountry='Ghana',defaultRegion='',inputClass='cq-select'}:{defaultCountry?:string;defaultRegion?:string;inputClass?:string}){
  const initialCountry=SUPPORTED_COUNTRIES.includes(defaultCountry as any)?defaultCountry:'Ghana';
  const [country,setCountry]=useState(initialCountry);
  const regions=regionsFor(country);
  const safeRegion=regions.includes(defaultRegion as any)?defaultRegion:'';
  return <>
    <div>
      <label className="field-label" htmlFor="country">Country</label>
      <select id="country" name="country" className={inputClass} value={country} onChange={e=>setCountry(e.target.value)} required>
        {SUPPORTED_COUNTRIES.map(item=><option value={item} key={item}>{item}</option>)}
      </select>
    </div>
    <div>
      <label className="field-label" htmlFor="region">Region / state / province</label>
      <select key={country} id="region" name="region" className={inputClass} defaultValue={safeRegion} required>
        <option value="" disabled>Select a region</option>
        {regions.map(item=><option value={item} key={item}>{item}</option>)}
      </select>
    </div>
  </>;
}
