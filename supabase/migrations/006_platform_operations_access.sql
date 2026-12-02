-- Granular CIRQUVO platform operations access.
alter table public.profiles
  add column if not exists platform_permissions text[] not null default '{}'::text[];

create index if not exists profiles_platform_role_idx on public.profiles(platform_role);

comment on column public.profiles.platform_permissions is
  'Granular platform-control permissions: verification, listings, disputes, support, settlements, team.';
