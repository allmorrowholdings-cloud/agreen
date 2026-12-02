-- Fix first-organization bootstrap under RLS without weakening tenant isolation.

create or replace function public.is_org_creator(org uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists(
    select 1
    from public.organizations o
    where o.id = org
      and o.created_by = auth.uid()
  )
$$;

revoke all on function public.is_org_creator(uuid) from public;
grant execute on function public.is_org_creator(uuid) to authenticated;

-- Let the creator read the pending organization they just created. This is
-- necessary during bootstrap before organization_members exists.
drop policy if exists "organizations public verified select" on public.organizations;
create policy "organizations public verified select"
on public.organizations
for select
using(
  verification_status = 'verified'
  or created_by = auth.uid()
  or public.is_org_member(id)
  or public.is_platform_staff()
);

-- The previous policy queried organizations directly from inside the policy.
-- Because that new pending organization was itself hidden by RLS, the check
-- evaluated false. The SECURITY DEFINER helper performs only this ownership
-- test while still binding ownership to auth.uid().
drop policy if exists "members bootstrap insert" on public.organization_members;
create policy "members bootstrap insert"
on public.organization_members
for insert
to authenticated
with check(
  (user_id = auth.uid() and public.is_org_creator(organization_id))
  or public.is_org_admin(organization_id)
  or public.is_platform_staff()
);

-- Allows the creator to remove a just-created organization if bootstrap fails
-- before any membership is established. Existing organizations with members
-- are not covered by this policy.
drop policy if exists "organizations creator bootstrap delete" on public.organizations;
create policy "organizations creator bootstrap delete"
on public.organizations
for delete
to authenticated
using(
  created_by = auth.uid()
  and not exists (
    select 1
    from public.organization_members m
    where m.organization_id = id
  )
);
