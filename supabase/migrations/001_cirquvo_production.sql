SET search_path TO public, extensions;
-- CIRQUVO production schema
-- Apply with Supabase CLI: supabase db push
create extension if not exists pgcrypto;
create extension if not exists postgis;

DO $$ BEGIN create type public.platform_role as enum ('user','operator','finance','admin'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN create type public.organization_type as enum ('supplier','buyer','processor','logistics','enterprise','mixed'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN create type public.member_role as enum ('owner','admin','supplier','buyer','logistics','finance','operator','enterprise_member'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN create type public.verification_status as enum ('pending','verified','rejected','suspended'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN create type public.listing_kind as enum ('rescue','exchange'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN create type public.listing_status as enum ('draft','active','matched','reserved','fulfilled','expired','cancelled','suspended'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN create type public.match_status as enum ('suggested','viewed','accepted','declined','expired'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN create type public.offer_status as enum ('pending','accepted','declined','withdrawn','expired'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN create type public.order_status as enum ('awaiting_payment','paid','pickup_scheduled','in_transit','delivered','completed','cancelled','disputed','refunded'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN create type public.quote_status as enum ('pending','accepted','declined','expired'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN create type public.shipment_status as enum ('unassigned','quoted','assigned','pickup_scheduled','picked_up','in_transit','delivered','cancelled'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN create type public.dispute_status as enum ('open','under_review','resolved','rejected'); EXCEPTION WHEN duplicate_object THEN null; END $$;

create table if not exists public.profiles(
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  avatar_url text,
  preferred_language text not null default 'en',
  platform_role public.platform_role not null default 'user',
  notification_email boolean not null default true,
  notification_sms boolean not null default false,
  notification_whatsapp boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.organizations(
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  type public.organization_type not null default 'mixed',
  verification_status public.verification_status not null default 'pending',
  description text,
  phone text,
  email text,
  website text,
  tax_id text,
  address text,
  city text,
  region text,
  country text not null default 'Ghana',
  latitude numeric,
  longitude numeric,
  location extensions.geography(point,4326) generated always as (
    case when latitude is not null and longitude is not null then extensions.st_setsrid(extensions.st_makepoint(longitude,latitude),4326)::extensions.geography else null end
  ) stored,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists organizations_location_idx on public.organizations using gist(location);

create table if not exists public.organization_members(
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.member_role not null,
  created_at timestamptz not null default now(),
  primary key(organization_id,user_id)
);

create table if not exists public.resource_listings(
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  kind public.listing_kind not null,
  status public.listing_status not null default 'draft',
  title text not null,
  category text not null,
  subcategory text,
  quantity numeric not null check(quantity>0),
  unit text not null,
  condition_grade text not null default 'unknown' check(condition_grade in('excellent','good','fair','processing_only','unknown')),
  condition_notes text,
  harvested_at timestamptz,
  available_at timestamptz,
  expires_at timestamptz,
  asking_price numeric check(asking_price is null or asking_price>=0),
  negotiable boolean not null default true,
  currency text not null default 'GHS',
  location_label text,
  city text,
  region text,
  country text not null default 'Ghana',
  latitude numeric,
  longitude numeric,
  location extensions.geography(point,4326) generated always as (
    case when latitude is not null and longitude is not null then extensions.st_setsrid(extensions.st_makepoint(longitude,latitude),4326)::extensions.geography else null end
  ) stored,
  contamination_status text not null default 'none_known',
  recurring_frequency text not null default 'one_time',
  rescue_window_hours numeric,
  urgency_score numeric,
  urgency_band text,
  metadata jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists resource_listings_location_idx on public.resource_listings using gist(location);
create index if not exists resource_listings_status_idx on public.resource_listings(status,kind,created_at desc);
create index if not exists resource_listings_category_idx on public.resource_listings(category,status);

create table if not exists public.listing_media(
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.resource_listings(id) on delete cascade,
  storage_path text not null,
  public_url text,
  media_type text not null default 'image',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.demand_profiles(
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  title text not null,
  kind text not null default 'all' check(kind in('rescue','exchange','all')),
  category text not null,
  min_quantity numeric not null default 0,
  max_quantity numeric not null check(max_quantity>0),
  unit text not null,
  min_price numeric,
  max_price numeric,
  currency text not null default 'GHS',
  location_label text,
  latitude numeric,
  longitude numeric,
  location extensions.geography(point,4326) generated always as (
    case when latitude is not null and longitude is not null then extensions.st_setsrid(extensions.st_makepoint(longitude,latitude),4326)::extensions.geography else null end
  ) stored,
  radius_km numeric not null default 150 check(radius_km>0),
  recurring boolean not null default true,
  requirements jsonb not null default '{}'::jsonb,
  active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists demand_profiles_location_idx on public.demand_profiles using gist(location);
create index if not exists demand_profiles_category_idx on public.demand_profiles(category,active);

create table if not exists public.matches(
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.resource_listings(id) on delete cascade,
  demand_profile_id uuid not null references public.demand_profiles(id) on delete cascade,
  buyer_org_id uuid not null references public.organizations(id) on delete cascade,
  score numeric not null check(score>=0 and score<=100),
  components jsonb not null default '{}'::jsonb,
  explanation text,
  status public.match_status not null default 'suggested',
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(listing_id,demand_profile_id)
);

create table if not exists public.offers(
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.resource_listings(id) on delete cascade,
  buyer_org_id uuid not null references public.organizations(id),
  supplier_org_id uuid not null references public.organizations(id),
  quantity numeric not null check(quantity>0),
  unit text not null,
  unit_price numeric not null check(unit_price>=0),
  total numeric not null check(total>=0),
  currency text not null default 'GHS',
  pickup_terms text,
  note text,
  status public.offer_status not null default 'pending',
  expires_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders(
  id uuid primary key default gen_random_uuid(),
  offer_id uuid unique references public.offers(id),
  listing_id uuid not null references public.resource_listings(id),
  supplier_org_id uuid not null references public.organizations(id),
  buyer_org_id uuid not null references public.organizations(id),
  quantity numeric not null,
  unit text not null,
  subtotal numeric not null,
  platform_fee numeric not null default 0,
  logistics_amount numeric not null default 0,
  total_due numeric not null,
  currency text not null default 'GHS',
  status public.order_status not null default 'awaiting_payment',
  payment_status text not null default 'unpaid',
  settlement_status text not null default 'pending',
  terms jsonb not null default '{}'::jsonb,
  public_trace_token uuid not null default gen_random_uuid() unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_supplier_idx on public.orders(supplier_org_id,created_at desc);
create index if not exists orders_buyer_idx on public.orders(buyer_org_id,created_at desc);

create table if not exists public.logistics_quotes(
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  logistics_org_id uuid not null references public.organizations(id),
  amount numeric not null check(amount>=0),
  currency text not null default 'GHS',
  estimated_pickup_at timestamptz not null,
  eta_hours numeric not null check(eta_hours>0),
  notes text,
  status public.quote_status not null default 'pending',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.shipments(
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  logistics_org_id uuid references public.organizations(id),
  logistics_quote_id uuid references public.logistics_quotes(id),
  status public.shipment_status not null default 'unassigned',
  pickup_location_label text,
  delivery_location_label text,
  pickup_at timestamptz,
  picked_up_at timestamptz,
  delivered_at timestamptz,
  eta_at timestamptz,
  pickup_proof jsonb,
  delivery_proof jsonb,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payments(
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null,
  provider_reference text not null unique,
  provider_transaction_id text,
  amount numeric not null check(amount>=0),
  currency text not null default 'GHS',
  status text not null default 'pending',
  payment_url text,
  metadata jsonb not null default '{}'::jsonb,
  webhook_history jsonb not null default '[]'::jsonb,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.impact_records(
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  organization_id uuid not null references public.organizations(id),
  quantity_diverted numeric not null,
  unit text not null,
  value_recovered numeric not null default 0,
  currency text not null default 'GHS',
  destination_category text,
  methodology_version text not null default 'commercial-v1',
  environmental_estimates jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.disputes(
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  opened_by uuid references public.profiles(id) on delete set null,
  reason text not null,
  detail text,
  evidence jsonb not null default '[]'::jsonb,
  status public.dispute_status not null default 'open',
  resolution text,
  resolved_by uuid references public.profiles(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications(user_id,created_at desc);

create table if not exists public.audit_events(
  id bigint generated always as identity primary key,
  actor_user_id uuid references public.profiles(id) on delete set null,
  organization_id uuid references public.organizations(id),
  action text not null,
  object_type text not null,
  object_id text not null,
  event_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_object_idx on public.audit_events(object_type,object_id,created_at);

create table if not exists public.contact_requests(
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  organization text,
  message text not null,
  status text not null default 'new',
  created_at timestamptz not null default now()
);

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end $$;
DO $$ DECLARE t text; BEGIN FOREACH t IN ARRAY ARRAY['profiles','organizations','resource_listings','demand_profiles','matches','offers','orders','logistics_quotes','shipments','payments','disputes'] LOOP EXECUTE format('drop trigger if exists %I_touch on public.%I',t,t); EXECUTE format('create trigger %I_touch before update on public.%I for each row execute function public.touch_updated_at()',t,t); END LOOP; END $$;

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into public.profiles(id,full_name) values(new.id,coalesce(new.raw_user_meta_data->>'full_name','')) on conflict(id) do nothing; return new; end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

create or replace function public.slugify(value text) returns text language sql immutable as $$ select trim(both '-' from regexp_replace(lower(coalesce(value,'')),'[^a-z0-9]+','-','g')) $$;
create or replace function public.is_org_member(org uuid) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.organization_members m where m.organization_id=org and m.user_id=auth.uid()) $$;
create or replace function public.is_org_admin(org uuid) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.organization_members m where m.organization_id=org and m.user_id=auth.uid() and m.role in('owner','admin')) $$;
create or replace function public.is_platform_staff() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.profiles p where p.id=auth.uid() and p.platform_role in('operator','finance','admin')) $$;
create or replace function public.can_access_order(order_uuid uuid) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.orders o where o.id=order_uuid and (public.is_org_member(o.supplier_org_id) or public.is_org_member(o.buyer_org_id) or public.is_platform_staff())) $$;

-- Public listing query with distance, suitable for marketplace.
create or replace function public.marketplace_listings(p_kind text default null,p_category text default null,p_lat numeric default null,p_lng numeric default null,p_radius_km numeric default null,p_limit int default 60)
returns table(id uuid,organization_id uuid,organization_name text,kind public.listing_kind,status public.listing_status,title text,category text,quantity numeric,unit text,condition_grade text,asking_price numeric,currency text,location_label text,latitude numeric,longitude numeric,rescue_window_hours numeric,urgency_band text,created_at timestamptz,distance_km numeric,cover_url text)
language sql stable security definer set search_path=public as $$
select l.id,l.organization_id,o.name,l.kind,l.status,l.title,l.category,l.quantity,l.unit,l.condition_grade,l.asking_price,l.currency,l.location_label,l.latitude,l.longitude,l.rescue_window_hours,l.urgency_band,l.created_at,
case when p_lat is not null and p_lng is not null and l.location is not null then round((extensions.st_distance(l.location,extensions.st_setsrid(extensions.st_makepoint(p_lng,p_lat),4326)::extensions.geography)/1000)::numeric,1) else null end,
(select lm.public_url from public.listing_media lm where lm.listing_id=l.id order by lm.sort_order,lm.created_at limit 1)
from public.resource_listings l join public.organizations o on o.id=l.organization_id
where o.verification_status='verified' and l.status in('active','matched','reserved') and (p_kind is null or l.kind::text=p_kind) and (p_category is null or p_category='' or lower(l.category)=lower(p_category))
and (p_lat is null or p_lng is null or p_radius_km is null or l.location is null or extensions.st_dwithin(l.location,extensions.st_setsrid(extensions.st_makepoint(p_lng,p_lat),4326)::extensions.geography,p_radius_km*1000))
order by case when l.kind='rescue' then coalesce(l.urgency_score,0) else 0 end desc,l.created_at desc limit greatest(1,least(p_limit,100)); $$;

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.resource_listings enable row level security;
alter table public.listing_media enable row level security;
alter table public.demand_profiles enable row level security;
alter table public.matches enable row level security;
alter table public.offers enable row level security;
alter table public.orders enable row level security;
alter table public.logistics_quotes enable row level security;
alter table public.shipments enable row level security;
alter table public.payments enable row level security;
alter table public.impact_records enable row level security;
alter table public.disputes enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_events enable row level security;
alter table public.contact_requests enable row level security;

-- Drop/recreate policies for idempotent migration development.
DO $$ DECLARE r record; BEGIN FOR r IN select schemaname,tablename,policyname from pg_policies where schemaname='public' LOOP EXECUTE format('drop policy if exists %I on %I.%I',r.policyname,r.schemaname,r.tablename); END LOOP; END $$;

create policy "profiles own or staff select" on public.profiles for select using(id=auth.uid() or public.is_platform_staff());
create policy "profiles self update" on public.profiles for update using(id=auth.uid()) with check(id=auth.uid());

create policy "organizations public verified select" on public.organizations for select using(verification_status='verified' or public.is_org_member(id) or public.is_platform_staff());
create policy "organizations authenticated insert" on public.organizations for insert to authenticated with check(created_by=auth.uid());
create policy "organizations admins update" on public.organizations for update using(public.is_org_admin(id) or public.is_platform_staff()) with check(public.is_org_admin(id) or public.is_platform_staff());

create policy "members org select" on public.organization_members for select using(user_id=auth.uid() or public.is_org_member(organization_id) or public.is_platform_staff());
create policy "members bootstrap insert" on public.organization_members for insert to authenticated with check(user_id=auth.uid() and exists(select 1 from public.organizations o where o.id=organization_id and o.created_by=auth.uid()) or public.is_org_admin(organization_id) or public.is_platform_staff());
create policy "members admins manage" on public.organization_members for update using(public.is_org_admin(organization_id) or public.is_platform_staff());
create policy "members admins delete" on public.organization_members for delete using(public.is_org_admin(organization_id) or public.is_platform_staff());

create policy "listings public or member select" on public.resource_listings for select using((status in('active','matched','reserved','fulfilled') and exists(select 1 from public.organizations o where o.id=organization_id and o.verification_status='verified')) or public.is_org_member(organization_id) or public.is_platform_staff());
create policy "listings members insert" on public.resource_listings for insert to authenticated with check(public.is_org_member(organization_id) and created_by=auth.uid());
create policy "listings members update" on public.resource_listings for update using(public.is_org_member(organization_id) or public.is_platform_staff()) with check(public.is_org_member(organization_id) or public.is_platform_staff());
create policy "listings members delete" on public.resource_listings for delete using(public.is_org_member(organization_id) or public.is_platform_staff());

create policy "media public select" on public.listing_media for select using(exists(select 1 from public.resource_listings l join public.organizations o on o.id=l.organization_id where l.id=listing_id and ((l.status in('active','matched','reserved','fulfilled') and o.verification_status='verified') or public.is_org_member(l.organization_id) or public.is_platform_staff())));
create policy "media members insert" on public.listing_media for insert to authenticated with check(exists(select 1 from public.resource_listings l where l.id=listing_id and public.is_org_member(l.organization_id)));
create policy "media members delete" on public.listing_media for delete using(exists(select 1 from public.resource_listings l where l.id=listing_id and public.is_org_member(l.organization_id)) or public.is_platform_staff());

create policy "demand org select" on public.demand_profiles for select using(public.is_org_member(organization_id) or public.is_platform_staff());
create policy "demand members insert" on public.demand_profiles for insert to authenticated with check(public.is_org_member(organization_id) and created_by=auth.uid());
create policy "demand members update" on public.demand_profiles for update using(public.is_org_member(organization_id) or public.is_platform_staff()) with check(public.is_org_member(organization_id) or public.is_platform_staff());
create policy "demand members delete" on public.demand_profiles for delete using(public.is_org_member(organization_id) or public.is_platform_staff());

create policy "matches parties select" on public.matches for select using(public.is_org_member(buyer_org_id) or exists(select 1 from public.resource_listings l where l.id=listing_id and public.is_org_member(l.organization_id)) or public.is_platform_staff());
create policy "matches parties update" on public.matches for update using(public.is_org_member(buyer_org_id) or exists(select 1 from public.resource_listings l where l.id=listing_id and public.is_org_member(l.organization_id)) or public.is_platform_staff());

create policy "offers parties select" on public.offers for select using(public.is_org_member(buyer_org_id) or public.is_org_member(supplier_org_id) or public.is_platform_staff());
create policy "offers buyer insert" on public.offers for insert to authenticated with check(public.is_org_member(buyer_org_id) and created_by=auth.uid());
create policy "offers parties update" on public.offers for update using(public.is_org_member(buyer_org_id) or public.is_org_member(supplier_org_id) or public.is_platform_staff());

create policy "orders parties select" on public.orders for select using(public.is_org_member(buyer_org_id) or public.is_org_member(supplier_org_id) or public.is_platform_staff());
create policy "orders parties update" on public.orders for update using(public.is_org_member(buyer_org_id) or public.is_org_member(supplier_org_id) or public.is_platform_staff());

create policy "quotes relevant select" on public.logistics_quotes for select using(public.is_org_member(logistics_org_id) or public.can_access_order(order_id) or public.is_platform_staff());
create policy "quotes logistics insert" on public.logistics_quotes for insert to authenticated with check(public.is_org_member(logistics_org_id) and created_by=auth.uid());
create policy "quotes relevant update" on public.logistics_quotes for update using(public.is_org_member(logistics_org_id) or public.can_access_order(order_id) or public.is_platform_staff());

create policy "shipments relevant select" on public.shipments for select using(public.can_access_order(order_id) or (logistics_org_id is not null and public.is_org_member(logistics_org_id)) or public.is_platform_staff());
create policy "shipments relevant update" on public.shipments for update using(public.can_access_order(order_id) or (logistics_org_id is not null and public.is_org_member(logistics_org_id)) or public.is_platform_staff());

create policy "payments parties select" on public.payments for select using(public.can_access_order(order_id) or public.is_platform_staff());
create policy "impact org select" on public.impact_records for select using(public.is_org_member(organization_id) or public.is_platform_staff());
create policy "disputes parties select" on public.disputes for select using(public.can_access_order(order_id) or public.is_platform_staff());
create policy "disputes parties insert" on public.disputes for insert to authenticated with check(opened_by=auth.uid() and public.can_access_order(order_id));
create policy "notifications self select" on public.notifications for select using(user_id=auth.uid());
create policy "notifications self update" on public.notifications for update using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy "audit org select" on public.audit_events for select using((organization_id is not null and public.is_org_member(organization_id)) or public.is_platform_staff());

-- Storage buckets
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('listing-media','listing-media',true,6291456,array['image/jpeg','image/png','image/webp']) on conflict(id) do update set public=true,file_size_limit=6291456,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('transaction-proof','transaction-proof',false,10485760,array['image/jpeg','image/png','image/webp','application/pdf']) on conflict(id) do update set public=false,file_size_limit=10485760,allowed_mime_types=array['image/jpeg','image/png','image/webp','application/pdf'];

-- Storage RLS uses organization id as first path segment.
drop policy if exists "listing media public read" on storage.objects;
drop policy if exists "listing media org upload" on storage.objects;
drop policy if exists "listing media org update" on storage.objects;
drop policy if exists "listing media org delete" on storage.objects;
create policy "listing media public read" on storage.objects for select using(bucket_id='listing-media');
create policy "listing media org upload" on storage.objects for insert to authenticated with check(bucket_id='listing-media' and public.is_org_member(((storage.foldername(name))[1])::uuid));
create policy "listing media org update" on storage.objects for update to authenticated using(bucket_id='listing-media' and public.is_org_member(((storage.foldername(name))[1])::uuid));
create policy "listing media org delete" on storage.objects for delete to authenticated using(bucket_id='listing-media' and public.is_org_member(((storage.foldername(name))[1])::uuid));

-- transaction proof: first path segment is order id; access is validated through the order.
drop policy if exists "proof parties read" on storage.objects;
drop policy if exists "proof parties upload" on storage.objects;
create policy "proof parties read" on storage.objects for select to authenticated using(bucket_id='transaction-proof' and public.can_access_order(((storage.foldername(name))[1])::uuid));
create policy "proof parties upload" on storage.objects for insert to authenticated with check(bucket_id='transaction-proof' and public.can_access_order(((storage.foldername(name))[1])::uuid));

grant execute on function public.marketplace_listings(text,text,numeric,numeric,numeric,int) to anon,authenticated;
grant execute on function public.is_org_member(uuid) to authenticated;
grant execute on function public.is_org_admin(uuid) to authenticated;
grant execute on function public.is_platform_staff() to authenticated;
grant execute on function public.can_access_order(uuid) to authenticated;




