
import { appPath } from "@/lib/app-path";
import { notFound, redirect } from 'next/navigation';
import { getWorkspaceContext } from '@/lib/workspace';
import { createAdminClient } from '@/lib/supabase/admin';
import { LogisticsQuoteForm } from '@/components/forms/LogisticsQuoteForm';
import { ShipmentUpdateForm } from '@/components/forms/ShipmentUpdateForm';
import { ProofUploadForm } from '@/components/forms/ProofUploadForm';
import { money } from '@/lib/format';
import { StatusBadge } from '@/components/StatusBadge';

export default async function Page({params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  const ctx=await getWorkspaceContext();
  const org=ctx.membership!.organization;
  if(!(org.type==='logistics'||ctx.membership!.role==='logistics'))redirect('/move');
  const admin=createAdminClient();
  const {data:rawOrder}=await admin.from('orders').select('id,quantity,unit,subtotal,currency,status,payment_status,created_at,listing:resource_listings(title,category,condition_grade,location_label,city,region),supplier:organizations!orders_supplier_org_id_fkey(name,city,region),buyer:organizations!orders_buyer_org_id_fkey(name,city,region),quotes:logistics_quotes(*),shipment:shipments(*)').eq('id',id).maybeSingle();
  const o:any=rawOrder;
  if(!o)notFound();
  const existing=(o.quotes||[]).find((q:any)=>q.logistics_org_id===org.id);
  const assigned=o.shipment?.logistics_org_id===org.id&&existing?.status==='accepted';
  const openForQuote=o.payment_status!=='paid'&&o.status==='awaiting_payment';
  if(!openForQuote&&!assigned)notFound();
  const movementLive=assigned&&o.payment_status==='paid'&&!['completed','cancelled','refunded'].includes(o.status);

  return <div>
    <div className="page-head"><div><div className="cq-kicker">aGreen Move · {o.id.slice(0,8).toUpperCase()}</div><h1>{o.listing?.title}</h1><p>{o.listing?.location_label||o.supplier?.city||'Supplier'} → {o.buyer?.city||o.buyer?.region||'Buyer location'}</p></div><div className="page-actions"><StatusBadge status={movementLive?o.shipment?.status:(existing?.status||'open')}/></div></div>
    <div className="row g-3"><div className="col-xl-7">
      <div className="app-card"><div className="app-card-head"><h2>Movement brief</h2></div><div className="app-card-body"><div className="detail-list"><div><small>Quantity</small><strong>{o.quantity} {o.unit}</strong></div><div><small>Resource value</small><strong>{money(o.subtotal,o.currency)}</strong></div><div><small>Category</small><strong>{o.listing?.category}</strong></div><div><small>Condition</small><strong>{o.listing?.condition_grade?.replaceAll('_',' ')}</strong></div><div><small>Pickup</small><strong>{o.listing?.location_label||o.supplier?.city||'Confirm with supplier'}</strong></div><div><small>Destination</small><strong>{[o.buyer?.city,o.buyer?.region].filter(Boolean).join(', ')||'Confirm with buyer'}</strong></div></div></div></div>
      {movementLive&&<div className="app-card mt-3"><div className="app-card-head"><h2>Movement controls</h2><span className="small text-muted">Assigned logistics partner</span></div><div className="app-card-body"><ShipmentUpdateForm orderId={o.id} currentStatus={o.shipment?.status||'pickup_scheduled'}/><div className="proof-grid mt-4"><div><ProofUploadForm orderId={o.id} proofType="pickup"/>{o.shipment?.pickup_proof&&<div className="proof-confirm">Pickup proof recorded ✓ · <a href={appPath(`/api/shipments/proof/download?orderId=${o.id}&type=pickup`)} target="_blank" rel="noreferrer">View</a></div>}</div><div><ProofUploadForm orderId={o.id} proofType="delivery"/>{o.shipment?.delivery_proof&&<div className="proof-confirm">Delivery proof recorded ✓ · <a href={appPath(`/api/shipments/proof/download?orderId=${o.id}&type=delivery`)} target="_blank" rel="noreferrer">View</a></div>}</div></div></div></div>}
    </div><div className="col-xl-5">
      <div className="app-card"><div className="app-card-head"><h2>{movementLive?'Your accepted quote':existing?'Your quote':'Quote this movement'}</h2></div><div className="app-card-body">{existing?<><div className="detail-list"><div><small>Amount</small><strong>{money(existing.amount,existing.currency)}</strong></div><div><small>Status</small><strong><StatusBadge status={existing.status}/></strong></div><div><small>Pickup</small><strong>{new Date(existing.estimated_pickup_at).toLocaleString()}</strong></div><div><small>ETA</small><strong>{existing.eta_hours}h</strong></div></div><p className="small text-muted mt-3">{movementLive?'Payment is verified. Keep pickup, proof and delivery status current here.':'The buyer or supplier can accept one quote before payment.'}</p></>:<LogisticsQuoteForm orderId={o.id}/>}</div></div>
    </div></div>
  </div>
}
