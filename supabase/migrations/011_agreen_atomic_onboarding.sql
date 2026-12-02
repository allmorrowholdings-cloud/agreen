-- Batch 05B: Atomic first-workspace creation.

create or replace function public.agreen_create_workspace(
    p_id uuid,
    p_name text,
    p_slug text,
    p_type public.organization_type,
    p_role public.member_role,
    p_phone text,
    p_city text,
    p_region text,
    p_country text,
    p_latitude numeric,
    p_longitude numeric
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
    v_user uuid := auth.uid();
    v_existing uuid;
begin
    if v_user is null then
        raise exception 'Authentication required';
    end if;

    if p_role not in (
        'owner', 'supplier', 'buyer',
        'logistics', 'enterprise_member'
    ) then
        raise exception 'Invalid onboarding role';
    end if;

    if p_name is null
       or char_length(trim(p_name)) not between 2 and 120
       or p_country is null
       or p_country not in (
          'Ghana', 'Nigeria', 'Kenya',
          'South Africa', 'Rwanda', 'Zambia'
       )
       or nullif(trim(p_region), '') is null
    then
        raise exception 'Invalid organization details';
    end if;

    perform pg_advisory_xact_lock(
        hashtextextended(v_user::text, 0)
    );

    select organization_id
    into v_existing
    from public.organization_members
    where user_id = v_user
    order by created_at asc
    limit 1;

    if v_existing is not null then
        return jsonb_build_object(
            'organizationId', v_existing,
            'existing', true
        );
    end if;

    insert into public.organizations (
        id, name, slug, type,
        phone, city, region, country,
        latitude, longitude, created_by
    ) values (
        p_id, trim(p_name), p_slug, p_type,
        p_phone, p_city, p_region, p_country,
        p_latitude, p_longitude, v_user
    );

    insert into public.organization_members (
        organization_id, user_id, role
    ) values (
        p_id, v_user, p_role
    );

    return jsonb_build_object(
        'organizationId', p_id,
        'existing', false
    );
end;
$$;

revoke all on function public.agreen_create_workspace(
    uuid, text, text,
    public.organization_type,
    public.member_role,
    text, text, text, text, numeric, numeric
) from public, anon;

grant execute on function public.agreen_create_workspace(
    uuid, text, text,
    public.organization_type,
    public.member_role,
    text, text, text, text, numeric, numeric
) to authenticated;

notify pgrst, 'reload schema';
