import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { getWorkspaceContext } from '@/lib/workspace';
import { money } from '@/lib/format';
import { StatusBadge } from '@/components/StatusBadge';
import { AcceptOfferButton } from '@/components/forms/AcceptOfferButton';

const decisionRoles = new Set(['owner','admin','supplier','operator','enterprise_member']);

export default async function Page({params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  const ctx=await getWorkspaceContext();
  const admin=createAdminClient();

  const {data:offer,error}=await admin
    .from('offers')
    .select('*, listing:resource_listings(id,title,location_label,status,organization_id), buyer:organizations!offers_buyer_org_id_fkey(id,name), supplier:organizations!offers_supplier_org_id_fkey(id,name)')
    .eq('id',id)
    .maybeSingle();

  if(error){
    console.error('[offer review] lookup failed',error.message);
    throw new Error(`Could not load this offer: ${error.message}`);
  }
  if(!offer) notFound();

  const membership=ctx.membership;
  if(!membership || membership.organization.id!==offer.supplier_org_id) redirect('/orders');
  if(!decisionRoles.has(String(membership.role))) redirect('/orders');

  return <div>
    <div className="page-head">
      <div>
        <div className="cq-kicker">Offer review</div>
        <h1>{offer.listing?.title||'Commercial offer'}</h1>
        <p>Review the buyer&apos;s proposed terms before accepting or declining.</p>
      </div>
      <StatusBadge status={offer.status}/>
    </div>

    <div className="row g-3">
      <div className="col-lg-7">
        <div className="app-card">
          <div className="app-card-head"><h2>Offer terms</h2></div>
          <div className="app-card-body">
            <div className="detail-list">
              <div><small>Buyer</small><strong>{offer.buyer?.name||'Buyer organization'}</strong></div>
              <div><small>Resource</small><strong>{offer.listing?.title||'Listing'}</strong></div>
              <div><small>Quantity</small><strong>{offer.quantity} {offer.unit}</strong></div>
              <div><small>Unit price</small><strong>{money(offer.unit_price,offer.currency)}</strong></div>
              <div><small>Total offer</small><strong>{money(offer.total,offer.currency)}</strong></div>
              <div><small>Pickup terms</small><strong>{offer.pickup_terms||'To be coordinated'}</strong></div>
              <div><small>Submitted</small><strong>{new Date(offer.created_at).toLocaleString()}</strong></div>
              <div><small>Listing status</small><strong><StatusBadge status={offer.listing?.status||'unknown'}/></strong></div>
            </div>
            {offer.note&&<div className="mt-4"><small className="text-muted">Buyer note</small><p className="mb-0 mt-1">{offer.note}</p></div>}
            {offer.status==='declined'&&offer.decision_reason&&<div className="form-error mt-4"><strong>Decline reason</strong><div>{offer.decision_reason}</div></div>}
          </div>
        </div>
        <div className="mt-3"><Link href="/orders" className="btn cq-btn-outline">← Back to orders</Link></div>
      </div>

      <div className="col-lg-5">
        <div className="app-card">
          <div className="app-card-head"><h2>Decision</h2></div>
          <div className="app-card-body">
            {offer.status==='pending'?<>
              <p className="small text-muted">Accepting creates the aGreen order and reserves this listing for the transaction. Declining requires a reason that will be shown to the buyer.</p>
              <AcceptOfferButton id={offer.id} status={offer.status}/>
            </>:<>
              <p className="small text-muted mb-2">This offer has already been decided.</p>
              <StatusBadge status={offer.status}/>
              {offer.status==='accepted'&&<p className="small text-muted mt-3 mb-0">The resulting transaction is available from Orders.</p>}
            </>}
          </div>
        </div>
      </div>
    </div>
  </div>;
}
