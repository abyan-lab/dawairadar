begin;

create table public.city_requests (
  id uuid primary key default gen_random_uuid(),
  city text not null check (city in ('Mardan', 'Islamabad', 'Lahore', 'Karachi')),
  requested_at timestamptz not null default now()
);

alter table public.city_requests enable row level security;
revoke all on public.city_requests from anon, authenticated;
grant insert (city) on public.city_requests to anon, authenticated;
create policy "Public submits city requests" on public.city_requests
  for insert to anon, authenticated with check (true);

commit;
