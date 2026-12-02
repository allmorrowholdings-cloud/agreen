import {ArrowRight,MapPin,PackageCheck,Recycle,Truck,WalletCards} from 'lucide-react';
import {createAdminClient} from '@/lib/supabase/admin';
import {getWorkspaceContext} from '@/lib/workspace';
import {TradeWasteLocationFields} from '@/components/forms/TradeWasteLocationFields';
import {cancelTradeWasteRequest,createTradeWasteRequest} from '@/app/(workspace)/trade-waste-actions';

export const metadata={title:'Trade Waste'};
const statusOrder=['requested','assigned','en_route','picked_up','weighed','verified','delivered','completed'];
const plasticOrder=['pet','hdpe'];
function labelStatus(v:string){return v.replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase())}
function stage(status:string){if(status==='cancelled'||status==='rejected')return -1;return statusOrder.indexOf(status)}

export default async function TradeWastePage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const ctx=await getWorkspaceContext();
  const org=ctx.membership!.organization as any;
  const admin=createAdminClient();
  const[{data:materials},{data:requests},params]=await Promise.all([
    admin.from('material_catalog').select('slug,name,category,default_unit').eq('active',true).eq('restricted',false),
    admin.from('pickup_requests').select('id,trade_reference,material_label,estimated_quantity,unit,city,region,status,created_at').eq('organization_id',org.id).eq('requested_by',ctx.user.id).eq('source_channel','trade_waste').order('created_at',{ascending:false}).limit(30),
    searchParams
  ]);
  const sorted=[...(materials||[])].sort((a:any,b:any)=>{
    const ai=plasticOrder.indexOf(a.slug),bi=plasticOrder.indexOf(b.slug);
    if(ai>=0||bi>=0)return (ai<0?99:ai)-(bi<0?99:bi);return String(a.category).localeCompare(String(b.category));
  });
  const created=typeof params.created==='string'?params.created:null;
  const error=typeof params.error==='string'?params.error:null;
  const errorMessage=error==='material'?'Choose a material to continue.':error==='quantity'?'Trade Waste starts at a minimum quantity of 50.':error==='location'?'Add a valid collection location.':error==='unavailable'?'That material is not available for Trade Waste.':error==='restricted'?'That material requires an approved specialist channel.':error==='failed'?'We could not start this trade. Please try again.':null;
  return <div className="trade-waste-page">
    <section className="trade-waste-hero">
      <div><div className="cq-kicker">TRADE WASTE</div><h1>Waste has a buyer.</h1><p>50+ units. We collect. Verify. Track. Settle.</p></div>
      <div className="trade-waste-symbol" aria-hidden="true"><Recycle size={46}/><span>50+</span></div>
    </section>
    {created&&<div className="trade-created"><PackageCheck size={18}/><span>Trade request <strong>{created}</strong> is live. Track it below.</span></div>}
    {errorMessage&&<div className="trade-form-error" role="alert"><span>{errorMessage}</span></div>}
    <section className="trade-waste-layout">
      <form action={createTradeWasteRequest} className="trade-waste-form">
        <div className="trade-form-head"><span>01</span><h2>What are you trading?</h2></div>
        {!sorted.length&&<div className="trade-material-empty">No tradeable materials are available yet.</div>}
        <div className="trade-material-grid">
          {sorted.map((m:any,index:number)=><label className="trade-material" key={m.slug}><input type="radio" name="materialSlug" value={m.slug} defaultChecked={index===0} required/><span><Recycle size={17}/><strong>{m.name}</strong><small>{m.category}</small></span></label>)}
        </div>
        <div className="trade-form-row"><label><span>Quantity</span><input className="cq-input" type="number" name="quantity" min="50" step="1" defaultValue="50" required/></label><label><span>Unit</span><select className="cq-select" name="unit" defaultValue="pieces"><option value="pieces">Pieces</option><option value="kg">Kilograms</option><option value="bags">Bags</option><option value="bundles">Bundles</option></select></label></div>
        <div className="trade-minimum"><strong>Minimum 50</strong><span>Example: 50 PET bottles, 50 kg cardboard or 50 aluminium cans.</span></div>
        <div className="trade-form-head"><span>02</span><h2>Where should we collect?</h2></div>
        <TradeWasteLocationFields/>
        <label className="trade-field"><span>Pickup address / landmark</span><input className="cq-input" name="address" placeholder="Street, landmark or collection point"/></label>
        <div className="trade-form-row"><label><span>City</span><input className="cq-input" name="city" defaultValue={org.city||''} required/></label><label><span>Region</span><input className="cq-input" name="region" defaultValue={org.region||''}/></label></div>
        <input type="hidden" name="country" value={org.country||'Ghana'}/>
        <label className="trade-field"><span>Preferred collection time</span><input className="cq-input" name="window" placeholder="Tomorrow, 2–5 PM"/></label>
        <label className="trade-field"><span>Collection note</span><textarea className="cq-textarea" name="notes" placeholder="Gate, bagging, access or material note"/></label>
        <button className="btn cq-btn-primary btn-lg trade-submit">Start trade <ArrowRight size={18}/></button>
        <p className="trade-settlement-note">Value is confirmed after collection and verification. Settlement follows the verified quantity.</p>
      </form>
      <aside className="trade-track-panel">
        <div className="trade-form-head"><span>LIVE</span><h2>Track trades</h2></div>
        {requests?.length?requests.map((r:any)=>{const s=stage(r.status);return <article className="trade-track-card" key={r.id}>
          <div className="trade-track-top"><div><small>{r.trade_reference||`TW-${String(r.id).slice(0,8).toUpperCase()}`}</small><h3>{r.material_label}</h3></div><span className={`trade-status trade-status-${r.status}`}>{labelStatus(r.status)}</span></div>
          <div className="trade-track-meta"><span>{r.estimated_quantity} {r.unit}</span><span><MapPin size={13}/>{r.city||r.region||'Location shared'}</span></div>
          {s>=0&&<div className="trade-progress"><i className={s>=0?'done':''}/><i className={s>=1?'done':''}/><i className={s>=3?'done':''}/><i className={s>=5?'done':''}/><i className={s>=7?'done':''}/></div>}
          <div className="trade-progress-labels"><span>Sent</span><span>Assigned</span><span>Collected</span><span>Verified</span><span>Done</span></div>
          {['requested','assigned'].includes(r.status)&&<form action={cancelTradeWasteRequest}><input type="hidden" name="id" value={r.id}/><button className="trade-cancel">Cancel request</button></form>}
        </article>}):<div className="trade-track-empty"><Truck size={28}/><h3>No trades yet.</h3><p>Your first request will appear here.</p></div>}
        <div className="trade-flow-mini"><div><Truck size={17}/><span>Collection</span></div><div><PackageCheck size={17}/><span>Verification</span></div><div><WalletCards size={17}/><span>Settlement</span></div></div>
      </aside>
    </section>
  </div>;
}
