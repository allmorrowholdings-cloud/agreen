begin;

alter table public.pickup_requests
  add column if not exists source_channel text not null default 'rescue',
  add column if not exists trade_reference text,
  add column if not exists latitude numeric,
  add column if not exists longitude numeric;

update public.pickup_requests set source_channel='rescue' where source_channel is null;

create unique index if not exists pickup_requests_trade_reference_unique
  on public.pickup_requests(trade_reference)
  where trade_reference is not null;

create index if not exists pickup_requests_trade_waste_status_idx
  on public.pickup_requests(source_channel,status,created_at desc);

do $$
begin
  if not exists(select 1 from pg_constraint where conname='pickup_requests_source_channel_check') then
    alter table public.pickup_requests
      add constraint pickup_requests_source_channel_check
      check(source_channel in ('rescue','trade_waste'));
  end if;
  if not exists(select 1 from pg_constraint where conname='pickup_requests_trade_waste_minimum_check') then
    alter table public.pickup_requests
      add constraint pickup_requests_trade_waste_minimum_check
      check(source_channel <> 'trade_waste' or estimated_quantity >= 50);
  end if;
  if not exists(select 1 from pg_constraint where conname='pickup_requests_trade_waste_latitude_check') then
    alter table public.pickup_requests
      add constraint pickup_requests_trade_waste_latitude_check
      check(latitude is null or latitude between -90 and 90);
  end if;
  if not exists(select 1 from pg_constraint where conname='pickup_requests_trade_waste_longitude_check') then
    alter table public.pickup_requests
      add constraint pickup_requests_trade_waste_longitude_check
      check(longitude is null or longitude between -180 and 180);
  end if;
end $$;

commit;
