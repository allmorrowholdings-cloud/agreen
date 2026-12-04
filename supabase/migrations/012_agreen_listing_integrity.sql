-- Batch 06A.2a
-- Atomic offer acceptance and marketplace integrity.
-- Preserve partial purchases and multi-organization support.

begin;

create or replace function public.accept_offer_atomic(
    p_offer_id uuid,
    p_actor_user_id uuid,
    p_fee_percent numeric default 3
)
returns uuid
language plpgsql
security definer
set search_path=public
as $$
declare
    off public.offers;
    lst public.resource_listings;
    target_listing_id uuid;
    existing_order uuid;
    new_order uuid;
    fee numeric;
begin
    -- Determine the listing before acquiring commercial locks.
    select listing_id
      into target_listing_id
      from public.offers
     where id=p_offer_id;

    if target_listing_id is null then
        raise exception 'Offer not found';
    end if;

    -- Always lock the listing first.
    select *
      into lst
      from public.resource_listings
     where id=target_listing_id
     for update;

    if lst.id is null then
        raise exception 'Listing not found';
    end if;

    -- Lock the offer after acquiring the listing lock.
    select *
      into off
      from public.offers
     where id=p_offer_id
     for update;

    if off.id is null
       or off.listing_id<>target_listing_id then
        raise exception 'Offer is no longer available';
    end if;

    if not exists(
        select 1
          from public.organization_members m
         where m.organization_id=off.supplier_org_id
           and m.user_id=p_actor_user_id
           and m.role in(
               'owner',
               'admin',
               'supplier',
               'operator',
               'enterprise_member'
           )
    ) then
        raise exception 'Only an authorized supplier can accept this offer';
    end if;

    if off.supplier_org_id<>lst.organization_id then
        raise exception 'Offer supplier does not match listing owner';
    end if;

    if off.buyer_org_id=off.supplier_org_id then
        raise exception 'An organization cannot purchase its own listing';
    end if;

    -- Preserve retry safety for previously accepted offers.
    select id
      into existing_order
      from public.orders
     where offer_id=off.id
     limit 1;

    if existing_order is not null then
        return existing_order;
    end if;

    if not exists(
        select 1
          from public.organizations
         where id=off.supplier_org_id
           and verification_status='verified'
    ) then
        raise exception 'Supplier organization must be verified';
    end if;

    if not exists(
        select 1
          from public.organizations
         where id=off.buyer_org_id
           and verification_status='verified'
    ) then
        raise exception 'Buyer organization must be verified';
    end if;

    if off.status<>'pending' then
        raise exception 'Offer is no longer pending';
    end if;

    if off.expires_at is not null
       and off.expires_at<=clock_timestamp() then
        raise exception 'Offer has expired';
    end if;

    if lst.status not in('active','matched') then
        raise exception 'Listing is not available';
    end if;

    if lst.expires_at is not null
       and lst.expires_at<=clock_timestamp() then
        raise exception 'Listing has expired';
    end if;

    if off.quantity is null
       or off.quantity::text in ('NaN','Infinity','-Infinity')
       or off.quantity<=0 then
        raise exception 'Invalid offer quantity';
    end if;

    if off.quantity>lst.quantity then
        raise exception 'Offer quantity exceeds remaining listing quantity';
    end if;

    if off.unit<>lst.unit then
        raise exception 'Listing unit has changed. Submit a new offer';
    end if;

    if off.currency<>lst.currency then
        raise exception 'Listing currency has changed. Submit a new offer';
    end if;

    if off.unit_price::text in ('NaN','Infinity','-Infinity')
       or off.total::text in ('NaN','Infinity','-Infinity')
       or off.unit_price<0
       or off.total<0
       or round(off.total,2)<>round(off.quantity*off.unit_price,2) then
        raise exception 'Invalid commercial offer amount';
    end if;

    if p_fee_percent is null
       or p_fee_percent::text in ('NaN','Infinity','-Infinity')
       or p_fee_percent<0
       or p_fee_percent>100 then
        raise exception 'Invalid platform fee';
    end if;

    fee=round((off.total*p_fee_percent)/100,2);

    insert into public.orders(
        offer_id,
        listing_id,
        supplier_org_id,
        buyer_org_id,
        quantity,
        unit,
        subtotal,
        platform_fee,
        total_due,
        currency,
        status,
        terms
    )
    values(
        off.id,
        off.listing_id,
        off.supplier_org_id,
        off.buyer_org_id,
        off.quantity,
        off.unit,
        off.total,
        fee,
        off.total,
        off.currency,
        'awaiting_payment',
        jsonb_build_object(
            'pickup_terms',off.pickup_terms,
            'note',off.note,
            'partial_fill',(off.quantity<lst.quantity)
        )
    )
    returning id into new_order;

    update public.offers
       set status='accepted',
           decided_at=now()
     where id=off.id;

    if off.quantity<lst.quantity then

        update public.resource_listings
           set quantity=quantity-off.quantity,
               status='active'
         where id=off.listing_id;

        update public.offers
           set status='declined',
               decided_at=now(),
               decision_reason='Insufficient remaining listing quantity.'
         where listing_id=off.listing_id
           and status='pending'
           and quantity>(lst.quantity-off.quantity);

    else

        update public.offers
           set status='declined',
               decided_at=now(),
               decision_reason='The remaining resource has been reserved.'
         where listing_id=off.listing_id
           and status='pending'
           and id<>off.id;

        update public.resource_listings
           set status='reserved'
         where id=off.listing_id;

    end if;

    insert into public.shipments(
        order_id,
        status,
        pickup_location_label
    )
    values(
        new_order,
        'unassigned',
        lst.location_label
    );

    return new_order;
end;
$$;

revoke all on function public.accept_offer_atomic(
    uuid,uuid,numeric
) from public,anon,authenticated;

grant execute on function public.accept_offer_atomic(
    uuid,uuid,numeric
) to service_role;

-- Reinforce the existing server-side mutation boundary.
revoke insert,update,delete
on public.resource_listings,
   public.listing_media,
   public.offers,
   public.orders
from anon,authenticated;

commit;