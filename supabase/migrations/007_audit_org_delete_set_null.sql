-- Preserve CIRQUVO audit history while allowing an organization record to be removed.
-- audit_events.organization_id is nullable, so SET NULL retains the immutable event
-- without keeping the deleted organization row alive through a restrictive FK.

alter table public.audit_events
  drop constraint if exists audit_events_organization_id_fkey;

alter table public.audit_events
  add constraint audit_events_organization_id_fkey
  foreign key (organization_id)
  references public.organizations(id)
  on delete set null;
