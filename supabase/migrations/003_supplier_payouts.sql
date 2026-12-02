-- Verified organization payout destinations for provider-executed supplier settlements.
create table if not exists public.organization_payout_accounts(
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null unique references public.organizations(id) on delete cascade,
  provider text not null default 'paystack' check(provider in('paystack')),
  channel text not null check(channel in('mobile_money','ghipss')),
  account_name text not null,
  account_mask text not null,
  bank_code text not null,
  recipient_code text not null,
  status text not null default 'verified' check(status in('verified','disabled')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.organization_payout_accounts enable row level security;
drop policy if exists "payout account organization read" on public.organization_payout_accounts;
create policy "payout account finance read" on public.organization_payout_accounts for select using(public.is_platform_finance());
revoke insert,update,delete on public.organization_payout_accounts from anon,authenticated;
revoke select on public.organization_payout_accounts from anon,authenticated;
create index if not exists organization_payout_accounts_recipient_idx on public.organization_payout_accounts(recipient_code);
drop trigger if exists organization_payout_accounts_touch on public.organization_payout_accounts;
create trigger organization_payout_accounts_touch before update on public.organization_payout_accounts for each row execute function public.touch_updated_at();
alter table public.settlements add column if not exists provider_transfer_code text;
create unique index if not exists settlements_payout_reference_unique on public.settlements(payout_reference) where payout_reference is not null;
