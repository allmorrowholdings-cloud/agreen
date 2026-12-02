-- CIRQUVO September 2026 blueprint operating foundations.
-- Adds real, empty-by-default operational records for citizen recovery, missions,
-- collectors, city incidents, hubs, wallet evidence, event recovery and learning.

create table if not exists public.material_catalog(
  slug text primary key,
  family text not null,
  name text not null,
  default_unit text not null default 'kg',
  handling_notes text,
  restricted boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.material_catalog(slug,family,name,default_unit,handling_notes,restricted) values
('pet','Plastics','PET','kg','Keep dry and separate from mixed waste.',false),
('hdpe','Plastics','HDPE','kg','Keep clean where practical and separate by material.',false),
('aluminium','Metals','Aluminium','kg','Remove obvious contamination before handoff.',false),
('cardboard','Paper & fibre','Cardboard','kg','Keep dry; flatten when safe and practical.',false),
('glass','Glass','Glass','kg','Separate broken glass safely and disclose breakage.',false),
('textiles','Textiles','Textiles','kg','Prioritize reuse and resale before fibre recovery.',false),
('organics','Organics','Food & green organics','kg','Keep separate from dry recyclables.',false),
('ewaste','E-waste','E-waste','kg','Use approved repair/recovery channels; batteries require special handling.',true),
('tyres','Tyres & rubber','Tyres & rubber','pieces','Store away from fire and standing water.',false),
('construction','Construction','Construction material','kg','Declare sharp, heavy or hazardous components.',false),
('agricultural','Agricultural','Agricultural residues','kg','Declare moisture and contamination where relevant.',false),
('drain-residue','Silt / drain residue','Drain residue','kg','Contaminated drain material requires controlled handling.',true)
on conflict(slug) do update set family=excluded.family,name=excluded.name,default_unit=excluded.default_unit,handling_notes=excluded.handling_notes,restricted=excluded.restricted;

create table if not exists public.pickup_requests(
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  requested_by uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid references public.resource_listings(id) on delete set null,
  material_slug text references public.material_catalog(slug),
  material_label text not null,
  estimated_quantity numeric check(estimated_quantity is null or estimated_quantity > 0),
  unit text not null default 'kg',
  mode text not null default 'pickup' check(mode in('pickup','dropoff')),
  pickup_address text,
  city text,
  region text,
  country text not null default 'Ghana',
  preferred_window text,
  accessibility_notes text,
  status text not null default 'requested' check(status in('requested','assigned','en_route','picked_up','weighed','verified','delivered','completed','cancelled','rejected')),
  assigned_collector_user_id uuid references public.profiles(id) on delete set null,
  assigned_operator_org_id uuid references public.organizations(id) on delete set null,
  verified_quantity numeric,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists pickup_requests_org_status_idx on public.pickup_requests(organization_id,status,created_at desc);
create index if not exists pickup_requests_assigned_idx on public.pickup_requests(assigned_collector_user_id,status);

create table if not exists public.recovery_hubs(
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete set null,
  name text not null,
  address text,
  city text,
  region text,
  country text not null default 'Ghana',
  latitude numeric,
  longitude numeric,
  accepted_materials text[] not null default '{}',
  opening_hours text,
  status text not null default 'pending' check(status in('pending','active','suspended','closed')),
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.recovery_missions(
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete set null,
  title text not null,
  mission_type text not null check(mission_type in('holiday','pre_event','post_event','school','community','corporate','flood_prep','monthly')),
  description text,
  city text,
  region text,
  country text not null default 'Ghana',
  starts_at timestamptz,
  ends_at timestamptz,
  material_slugs text[] not null default '{}',
  base_rate numeric,
  bonus_rate numeric,
  currency text not null default 'GHS',
  budget_total numeric,
  budget_remaining numeric,
  verification_rules text,
  status text not null default 'draft' check(status in('draft','active','paused','completed','cancelled')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.mission_participants(
  mission_id uuid not null references public.recovery_missions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete set null,
  status text not null default 'joined' check(status in('joined','submitted','verified','completed','disqualified','withdrawn')),
  verified_quantity numeric,
  unit text,
  reward_amount numeric,
  joined_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key(mission_id,user_id)
);

create table if not exists public.urban_incidents(
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete set null,
  reported_by uuid not null references public.profiles(id) on delete cascade,
  incident_type text not null check(incident_type in('blocked_drain','illegal_dump','overflow','litter_hotspot','post_event','other')),
  title text not null,
  description text,
  location_label text,
  city text,
  region text,
  country text not null default 'Ghana',
  latitude numeric,
  longitude numeric,
  severity text not null default 'normal' check(severity in('low','normal','high','urgent')),
  status text not null default 'reported' check(status in('reported','verified','assigned','in_progress','cleared','rejected')),
  public_visibility boolean not null default false,
  resolution_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists urban_incidents_status_idx on public.urban_incidents(status,created_at desc);

create table if not exists public.wallet_ledger(
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete set null,
  user_id uuid references public.profiles(id) on delete set null,
  order_id uuid references public.orders(id) on delete set null,
  pickup_request_id uuid references public.pickup_requests(id) on delete set null,
  mission_id uuid references public.recovery_missions(id) on delete set null,
  entry_type text not null check(entry_type in('earning','mission_bonus','pickup_fee','platform_fee','payout','refund','reversal','adjustment')),
  amount numeric not null,
  currency text not null default 'GHS',
  state text not null default 'pending' check(state in('pending','available','paid','reversed','failed')),
  description text,
  provider_reference text,
  created_at timestamptz not null default now()
);
create index if not exists wallet_ledger_org_idx on public.wallet_ledger(organization_id,created_at desc);

create table if not exists public.learning_cards(
  slug text primary key,
  title text not null,
  context text not null,
  body text not null,
  material_slugs text[] not null default '{}',
  safety_level text not null default 'general' check(safety_level in('general','caution','restricted')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
insert into public.learning_cards(slug,title,context,body,material_slugs,safety_level) values
('sort-pet-hdpe','Separate PET and HDPE','Sorting','Keep PET and HDPE separate where possible. Clean, dry material is easier to grade and usually more useful to a buyer or processor.',array['pet','hdpe'],'general'),
('contamination-value','Contamination changes value','Selling','Food, liquid, mixed polymers and other contamination can lower a material grade. Declare condition honestly before pickup.',array['pet','hdpe','cardboard'],'general'),
('drain-safety','Do not enter drains or floodwater','Incident reporting','Report a blocked drain from a safe position. CIRQUVO must never reward entering drains, floodwater or unsafe sites.',array['drain-residue'],'restricted'),
('ewaste-safe-channel','Use approved e-waste channels','Selling','Devices, boards and batteries can contain hazardous components. Use approved repair, reuse and recovery channels rather than ordinary household handling.',array['ewaste'],'caution'),
('reuse-first','Reuse before recovery','Preparing material','When an item can safely be repaired, reused or resold, that can preserve more value than immediately breaking it down for material recovery.',array[]::text[],'general')
on conflict(slug) do update set title=excluded.title,context=excluded.context,body=excluded.body,material_slugs=excluded.material_slugs,safety_level=excluded.safety_level;

create table if not exists public.event_recovery_requests(
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  requested_by uuid not null references public.profiles(id) on delete cascade,
  event_name text not null,
  event_type text not null,
  event_date date not null,
  location_label text not null,
  city text,
  region text,
  country text not null default 'Ghana',
  attendance_estimate integer check(attendance_estimate is null or attendance_estimate > 0),
  expected_streams text[] not null default '{}',
  setup_required boolean not null default false,
  collection_window text,
  notes text,
  status text not null default 'requested' check(status in('requested','reviewing','quoted','confirmed','in_service','verified','completed','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.drain_assets(
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete set null,
  asset_code text not null unique,
  name text not null,
  asset_type text not null check(asset_type in('drain_node','sediment_chamber','gross_pollutant_capture','interceptor','transfer_point')),
  location_label text,
  city text,
  region text,
  country text not null default 'Ghana',
  latitude numeric,
  longitude numeric,
  status text not null default 'proposed' check(status in('proposed','engineering_review','pilot','active','maintenance','retired')),
  last_inspected_at timestamptz,
  next_service_at timestamptz,
  capacity_note text,
  engineering_note text,
  created_at timestamptz not null default now()
);

-- RLS: browser clients get least privilege. Server actions additionally enforce membership.
do $$ declare t text; begin
  foreach t in array array['material_catalog','pickup_requests','recovery_hubs','recovery_missions','mission_participants','urban_incidents','wallet_ledger','learning_cards','event_recovery_requests','drain_assets'] loop
    execute format('alter table public.%I enable row level security',t);
  end loop;
end $$;

drop policy if exists "material catalog read" on public.material_catalog;
create policy "material catalog read" on public.material_catalog for select to authenticated using(active=true or public.is_platform_staff());
drop policy if exists "learning cards read" on public.learning_cards;
create policy "learning cards read" on public.learning_cards for select to authenticated using(active=true or public.is_platform_staff());
drop policy if exists "active hubs read" on public.recovery_hubs;
create policy "active hubs read" on public.recovery_hubs for select to authenticated using(status='active' or public.is_platform_staff() or (organization_id is not null and public.is_org_member(organization_id)));
drop policy if exists "active missions read" on public.recovery_missions;
create policy "active missions read" on public.recovery_missions for select to authenticated using(status='active' or public.is_platform_staff() or (organization_id is not null and public.is_org_member(organization_id)));

drop policy if exists "pickup own read" on public.pickup_requests;
create policy "pickup own read" on public.pickup_requests for select to authenticated using(requested_by=auth.uid() or public.is_org_member(organization_id) or assigned_collector_user_id=auth.uid() or public.is_platform_staff());
drop policy if exists "pickup own insert" on public.pickup_requests;
create policy "pickup own insert" on public.pickup_requests for insert to authenticated with check(requested_by=auth.uid() and public.is_org_member(organization_id));

drop policy if exists "mission participation own" on public.mission_participants;
create policy "mission participation own" on public.mission_participants for select to authenticated using(user_id=auth.uid() or (organization_id is not null and public.is_org_member(organization_id)) or public.is_platform_staff());

drop policy if exists "incident own read" on public.urban_incidents;
create policy "incident own read" on public.urban_incidents for select to authenticated using(reported_by=auth.uid() or public_visibility=true or (organization_id is not null and public.is_org_member(organization_id)) or public.is_platform_staff());
drop policy if exists "incident own insert" on public.urban_incidents;
create policy "incident own insert" on public.urban_incidents for insert to authenticated with check(reported_by=auth.uid() and (organization_id is null or public.is_org_member(organization_id)));

drop policy if exists "wallet own read" on public.wallet_ledger;
create policy "wallet own read" on public.wallet_ledger for select to authenticated using(user_id=auth.uid() or (organization_id is not null and public.is_org_member(organization_id)) or public.is_platform_staff());

drop policy if exists "event own read" on public.event_recovery_requests;
create policy "event own read" on public.event_recovery_requests for select to authenticated using(requested_by=auth.uid() or public.is_org_member(organization_id) or public.is_platform_staff());
drop policy if exists "event own insert" on public.event_recovery_requests;
create policy "event own insert" on public.event_recovery_requests for insert to authenticated with check(requested_by=auth.uid() and public.is_org_member(organization_id));

drop policy if exists "drain asset read" on public.drain_assets;
create policy "drain asset read" on public.drain_assets for select to authenticated using(status in('pilot','active','maintenance') or public.is_platform_staff() or (organization_id is not null and public.is_org_member(organization_id)));
