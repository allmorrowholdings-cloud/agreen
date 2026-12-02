-- CIRQUVO launch hardening: webhook idempotency, WhatsApp intake, settlements and phone linkage.

alter table public.profiles add column if not exists phone_e164 text;
update public.profiles set phone_e164=regexp_replace(phone,'\D','','g') where phone is not null and coalesce(phone_e164,'')='';
create unique index if not exists profiles_phone_e164_unique on public.profiles(phone_e164) where phone_e164 is not null and phone_e164<>'';

create table if not exists public.webhook_events(
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null,
  payload_hash text not null,
  status text not null default 'received' check(status in('received','processed','ignored','failed')),
  detail jsonb not null default '{}'::jsonb,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  unique(provider,event_id)
);
create index if not exists webhook_events_created_idx on public.webhook_events(provider,created_at desc);

create table if not exists public.inbound_messages(
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'whatsapp',
  provider_message_id text not null unique,
  sender_id text not null,
  profile_id uuid references public.profiles(id) on delete set null,
  organization_id uuid references public.organizations(id) on delete set null,
  message_type text not null default 'text',
  body text,
  extracted_data jsonb not null default '{}'::jsonb,
  listing_id uuid references public.resource_listings(id) on delete set null,
  status text not null default 'received' check(status in('received','unlinked','needs_details','draft_created','ignored','failed')),
  error_text text,
  raw_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  processed_at timestamptz
);
create index if not exists inbound_messages_sender_idx on public.inbound_messages(sender_id,created_at desc);

create table if not exists public.settlements(
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  supplier_org_id uuid not null references public.organizations(id),
  gross_amount numeric not null check(gross_amount>=0),
  platform_fee numeric not null default 0 check(platform_fee>=0),
  net_amount numeric not null check(net_amount>=0),
  currency text not null default 'GHS',
  payout_provider text,
  payout_reference text,
  status text not null default 'pending' check(status in('pending','ready','processing','paid','failed','on_hold','refunded')),
  note text,
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  paid_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists settlements_status_idx on public.settlements(status,created_at desc);

drop trigger if exists settlements_touch on public.settlements;
create trigger settlements_touch before update on public.settlements for each row execute function public.touch_updated_at();

alter table public.webhook_events enable row level security;
alter table public.inbound_messages enable row level security;
alter table public.settlements enable row level security;

-- Webhook and inbound payloads contain provider metadata and are intentionally service-role only.

create or replace function public.settlement_for_order(order_uuid uuid)
returns public.settlements
language plpgsql
security definer
set search_path=public
as $$
declare o public.orders; s public.settlements;
begin
  select * into o from public.orders where id=order_uuid;
  if o.id is null then raise exception 'Order not found'; end if;
  insert into public.settlements(order_id,supplier_org_id,gross_amount,platform_fee,net_amount,currency,status)
  values(o.id,o.supplier_org_id,o.subtotal,o.platform_fee,greatest(o.subtotal-o.platform_fee,0),o.currency,
    case when o.payment_status='paid' and o.status='completed' then 'ready' else 'pending' end)
  on conflict(order_id) do update set
    gross_amount=excluded.gross_amount,
    platform_fee=excluded.platform_fee,
    net_amount=excluded.net_amount,
    currency=excluded.currency,
    status=case when public.settlements.status in('paid','processing','on_hold') then public.settlements.status else excluded.status end
  returning * into s;
  return s;
end $$;
revoke all on function public.settlement_for_order(uuid) from public;
grant execute on function public.settlement_for_order(uuid) to service_role;

create or replace function public.accept_offer_atomic(p_offer_id uuid,p_actor_user_id uuid,p_fee_percent numeric default 3)
returns uuid
language plpgsql
security definer
set search_path=public
as $$
declare
  off public.offers;
  lst public.resource_listings;
  existing_order uuid;
  new_order uuid;
  fee numeric;
begin
  select * into off from public.offers where id=p_offer_id for update;
  if off.id is null then raise exception 'Offer not found'; end if;
  if not exists(select 1 from public.organization_members m where m.organization_id=off.supplier_org_id and m.user_id=p_actor_user_id and m.role in('owner','admin','supplier','operator','enterprise_member')) then raise exception 'Only the supplier can accept this offer'; end if;
  select id into existing_order from public.orders where offer_id=off.id limit 1;
  if existing_order is not null then return existing_order; end if;
  if off.status<>'pending' then raise exception 'Offer is no longer pending'; end if;
  if off.expires_at is not null and off.expires_at<now() then update public.offers set status='expired' where id=off.id; raise exception 'Offer has expired'; end if;
  select * into lst from public.resource_listings where id=off.listing_id for update;
  if lst.id is null then raise exception 'Listing not found'; end if;
  if lst.status not in('active','matched') then raise exception 'Listing is not available'; end if;
  if off.quantity>lst.quantity then raise exception 'Offer quantity exceeds remaining listing quantity'; end if;
  fee=round((off.total*greatest(0,p_fee_percent))/100,2);
  insert into public.orders(offer_id,listing_id,supplier_org_id,buyer_org_id,quantity,unit,subtotal,platform_fee,total_due,currency,status,terms)
  values(off.id,off.listing_id,off.supplier_org_id,off.buyer_org_id,off.quantity,off.unit,off.total,fee,off.total,off.currency,'awaiting_payment',jsonb_build_object('pickup_terms',off.pickup_terms,'note',off.note,'partial_fill',(off.quantity<lst.quantity)))
  returning id into new_order;
  update public.offers set status='accepted' where id=off.id;
  if off.quantity<lst.quantity then
    update public.resource_listings set quantity=quantity-off.quantity,status='active' where id=off.listing_id;
    update public.offers set status='declined' where listing_id=off.listing_id and status='pending' and quantity>(lst.quantity-off.quantity);
  else
    update public.offers set status='declined' where listing_id=off.listing_id and status='pending' and id<>off.id;
    update public.resource_listings set status='reserved' where id=off.listing_id;
  end if;
  insert into public.shipments(order_id,status,pickup_location_label) values(new_order,'unassigned',lst.location_label);
  return new_order;
end $$;
revoke all on function public.accept_offer_atomic(uuid,uuid,numeric) from public;
grant execute on function public.accept_offer_atomic(uuid,uuid,numeric) to service_role;

create or replace function public.is_platform_finance() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.profiles p where p.id=auth.uid() and p.platform_role in('finance','admin')) $$;
drop policy if exists "settlements parties select" on public.settlements;
drop policy if exists "settlements supplier or finance select" on public.settlements;
create policy "settlements supplier or finance select" on public.settlements for select using(public.is_org_member(supplier_org_id) or public.is_platform_finance());
grant execute on function public.is_platform_finance() to authenticated;

insert into public.settlements(order_id,supplier_org_id,gross_amount,platform_fee,net_amount,currency,status)
select o.id,o.supplier_org_id,o.subtotal,o.platform_fee,greatest(o.subtotal-o.platform_fee,0),o.currency,
case when o.payment_status='paid' and o.status='completed' then 'ready' else 'pending' end
from public.orders o
where o.status='completed'
on conflict(order_id) do nothing;


-- Production mutation boundary. Critical marketplace state changes must pass through
-- authenticated server routes / service-role functions, not direct browser writes.
revoke insert, update, delete on public.resource_listings from anon, authenticated;
revoke insert, update, delete on public.listing_media from anon, authenticated;
revoke insert, update, delete on public.demand_profiles from anon, authenticated;
revoke insert, update, delete on public.matches from anon, authenticated;
revoke insert, update, delete on public.offers from anon, authenticated;
revoke insert, update, delete on public.orders from anon, authenticated;
revoke insert, update, delete on public.logistics_quotes from anon, authenticated;
revoke insert, update, delete on public.shipments from anon, authenticated;
revoke insert, update, delete on public.payments from anon, authenticated;
revoke insert, update, delete on public.impact_records from anon, authenticated;
revoke insert, update, delete on public.settlements from anon, authenticated;
revoke insert, update, delete on public.audit_events from anon, authenticated;
revoke insert, update, delete on public.webhook_events from anon, authenticated;
revoke insert, update, delete on public.inbound_messages from anon, authenticated;

-- Uploads also go through validated server routes. Keep read policies intact.
drop policy if exists "listing media org upload" on storage.objects;
drop policy if exists "listing media org update" on storage.objects;
drop policy if exists "listing media org delete" on storage.objects;
drop policy if exists "proof parties upload" on storage.objects;
