alter table public.offers
  add column if not exists decision_reason text,
  add column if not exists decided_at timestamptz;

comment on column public.offers.decision_reason is 'Supplier decision reason, required by the application when an offer is declined.';
comment on column public.offers.decided_at is 'Timestamp when the supplier accepted or declined the offer.';
