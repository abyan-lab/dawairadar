begin;
drop table if exists public.analytics_events cascade;
drop table if exists public.pharmacy_reviews cascade;

alter table public.pharmacies
  add column if not exists city text not null default 'Peshawar' check (city in ('Peshawar', 'Mardan', 'Islamabad', 'Lahore', 'Karachi')),
  add column if not exists status text not null default 'pending' check (status in ('pending', 'active')),
  add column if not exists last_synced_at timestamptz,
  add column if not exists location_confirmed boolean not null default true;

update public.pharmacies set status = 'active' where is_verified or partner_token is not null;
create index if not exists pharmacies_status_sync_idx on public.pharmacies(status, last_synced_at);

alter table public.medicines
  add column if not exists name_ur text,
  add column if not exists image_url text check (image_url is null or image_url like 'https://%');

drop policy if exists "Public reads verified pharmacies" on public.pharmacies;
drop policy if exists "Public reads active pharmacies" on public.pharmacies; create policy "Public reads active pharmacies" on public.pharmacies for select to anon, authenticated using (status = 'active');
revoke select on public.pharmacies from public, anon, authenticated;
grant select (id, name, neighborhood, address, lat, lng, phone, whatsapp_number, open_time,
  close_time, is_verified, city, status, last_synced_at, location_confirmed) on public.pharmacies to anon, authenticated;

drop policy if exists "Public reads inventory" on public.pharmacy_inventory;
drop policy if exists "Public reads active pharmacy inventory" on public.pharmacy_inventory; create policy "Public reads active pharmacy inventory" on public.pharmacy_inventory
  for select to anon, authenticated using (exists (
    select 1 from public.pharmacies p where p.id = pharmacy_id and p.status = 'active'
  ));

create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null check (event_type in ('search', 'whatsapp_pickup', 'stock_sync', 'unmet_demand')),
  pharmacy_id uuid references public.pharmacies(id) on delete set null,
  demand_alert_id uuid references public.demand_alerts(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists analytics_events_type_idx on public.analytics_events(event_type, created_at desc);
create index if not exists analytics_events_demand_idx on public.analytics_events(demand_alert_id) where demand_alert_id is not null;
alter table public.analytics_events enable row level security;

create table if not exists public.stock_reviews (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  pickup_event_id uuid not null unique references public.analytics_events(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  tags text[] not null check (cardinality(tags) between 1 and 3 and tags <@ array['stock_confirmed', 'matched_drap', 'out_on_arrival']),
  created_at timestamptz not null default now()
);
create index if not exists stock_reviews_pharmacy_date_idx on public.stock_reviews(pharmacy_id, created_at desc);
alter table public.stock_reviews enable row level security;

create table if not exists public.app_feedback (
  id uuid primary key default gen_random_uuid(),
  rating smallint not null check (rating between 1 and 5),
  message text not null check (char_length(trim(message)) between 1 and 1000),
  created_at timestamptz not null default now()
);
alter table public.app_feedback enable row level security;

revoke all on public.analytics_events, public.stock_reviews, public.app_feedback from public, anon, authenticated;
grant all on public.analytics_events, public.stock_reviews, public.app_feedback to service_role;

-- Publish only the average and the last 30 days of distinct review tags.
create view public.pharmacy_review_summary as
select r.pharmacy_id, round(avg(r.rating), 1) as rating, count(*) as review_count,
  coalesce((
    select array_agg(distinct tag order by tag) from public.stock_reviews recent
    cross join lateral unnest(recent.tags) as tag
    where recent.pharmacy_id = r.pharmacy_id and recent.created_at >= now() - interval '30 days'
  ), array[]::text[]) as recent_tags
from public.stock_reviews r join public.pharmacies p on p.id = r.pharmacy_id and p.status = 'active'
group by r.pharmacy_id;
revoke all on public.pharmacy_review_summary from public, anon, authenticated;
grant select on public.pharmacy_review_summary to anon, authenticated, service_role;

-- Lock the authorized store and publish inventory, trust timestamp and analytics in one transaction.
create function public.publish_store_stock(p_token text, p_items jsonb)
returns jsonb language plpgsql set search_path = '' as $$
declare
  store_id uuid;
  sync_time timestamptz;
begin
  select id into store_id from public.pharmacies where partner_token = p_token and status = 'active' for update;
  if not found then return null; end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 500 then
    raise exception 'Invalid stock batch' using errcode = '22023';
  end if;
  sync_time := clock_timestamp();
  insert into public.pharmacy_inventory(pharmacy_id, medicine_id, in_stock, listed_price_pkr, updated_at)
  select store_id, item.medicine_id, item.in_stock, item.price, sync_time
  from jsonb_to_recordset(p_items) as item(medicine_id uuid, in_stock boolean, price numeric)
  on conflict(pharmacy_id, medicine_id) do update set
    in_stock = excluded.in_stock,
    listed_price_pkr = coalesce(excluded.listed_price_pkr, pharmacy_inventory.listed_price_pkr),
    updated_at = excluded.updated_at;
  update public.pharmacies set last_synced_at = sync_time where id = store_id;
  insert into public.analytics_events(event_type, pharmacy_id) values ('stock_sync', store_id);
  return jsonb_build_object('lastSyncedAt', sync_time, 'count', jsonb_array_length(p_items));
end;
$$;

create function public.record_medicine_request(p_query text, p_neighborhood text)
returns void language plpgsql set search_path = '' as $$
declare
  alert_id uuid;
begin
  insert into public.demand_alerts(medicine_query, neighborhood, status)
  values (p_query, p_neighborhood, 'OPEN') returning id into alert_id;
  insert into public.analytics_events(event_type, demand_alert_id) values ('unmet_demand', alert_id);
end;
$$;

create function public.record_stock_review(p_receipt uuid, p_rating smallint, p_tags text[])
returns boolean language plpgsql set search_path = '' as $$
declare
  store_id uuid;
begin
  update public.analytics_events set reviewed_at = now()
  where id = p_receipt and event_type = 'whatsapp_pickup' and reviewed_at is null
    and pharmacy_id is not null and created_at >= now() - interval '7 days'
  returning pharmacy_id into store_id;
  if not found then return false; end if;
  insert into public.stock_reviews(pharmacy_id, pickup_event_id, rating, tags)
  values (store_id, p_receipt, p_rating, p_tags);
  return true;
end;
$$;

create function public.founder_kpis()
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'pharmacies', (select count(*) from public.pharmacies where status = 'active'),
    'synced', (select count(*) from public.pharmacies where status = 'active' and last_synced_at >= now() - interval '7 days'),
    'searches', (select count(*) from public.analytics_events where event_type = 'search'),
    'pickups', (select count(*) from public.analytics_events where event_type = 'whatsapp_pickup'),
    'demand', (select coalesce(jsonb_agg(to_jsonb(d) order by d.count desc, d.query), '[]'::jsonb) from (
      select min(trim(a.medicine_query)) as query, count(*) as count
      from public.demand_alerts a left join public.analytics_events e
        on e.demand_alert_id = a.id and e.event_type = 'unmet_demand'
      where a.status = 'OPEN' and (e.id is not null or a.patient_phone is null)
      group by lower(regexp_replace(trim(a.medicine_query), '\s+', ' ', 'g'))
      order by count(*) desc, min(trim(a.medicine_query)) limit 10
    ) d)
  );
$$;

revoke execute on function public.publish_store_stock(text, jsonb), public.record_medicine_request(text, text), public.record_stock_review(uuid, smallint, text[]),
  public.founder_kpis() from public, anon, authenticated;
grant execute on function public.publish_store_stock(text, jsonb), public.record_medicine_request(text, text), public.record_stock_review(uuid, smallint, text[]),
  public.founder_kpis() to service_role;

-- Only the founder's server APIs read reports, and only the request endpoint adds new ones.
drop policy if exists "Public reads open alerts" on public.demand_alerts;
drop policy if exists "Public submits anonymous alerts" on public.demand_alerts;
revoke all on public.demand_alerts from public, anon, authenticated;
revoke insert (medicine_query, neighborhood, status) on public.demand_alerts from anon, authenticated;
grant all on public.demand_alerts, public.city_requests, public.pharmacies,
  public.pharmacy_inventory, public.medicines to service_role;

commit;


