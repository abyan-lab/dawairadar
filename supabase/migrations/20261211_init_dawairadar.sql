begin;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists postgis with schema extensions;
create table if not exists public.pharmacies(
 id uuid primary key default gen_random_uuid(), name text not null, neighborhood text not null,
 address text not null, lat double precision not null check(lat between -90 and 90), lng double precision not null check(lng between -180 and 180),
 location extensions.geography(point,4326) generated always as (extensions.st_setsrid(extensions.st_makepoint(lng,lat),4326)::extensions.geography) stored,
 phone text, whatsapp_number text, open_time time, close_time time, partner_token text unique, is_verified boolean not null default false
);
create table if not exists public.medicines(
 id uuid primary key default gen_random_uuid(), brand_name text not null, generic_formula text not null, category text not null,
 pack_size text not null, drap_mrp_pkr numeric(10,2) check(drap_mrp_pkr is null or drap_mrp_pkr>=0), drap_effective_from date, drap_source text,
 unique(brand_name,pack_size)
);
create table if not exists public.pharmacy_inventory(
 id uuid primary key default gen_random_uuid(), pharmacy_id uuid not null references public.pharmacies on delete cascade,
 medicine_id uuid not null references public.medicines on delete cascade, in_stock boolean not null default false,
 listed_price_pkr numeric(10,2) check(listed_price_pkr is null or listed_price_pkr>=0), updated_at timestamptz not null default now(),
 unique(pharmacy_id,medicine_id)
);
create table if not exists public.demand_alerts(
 id uuid primary key default gen_random_uuid(), medicine_query text not null check(length(trim(medicine_query)) between 2 and 200),
 neighborhood text not null, patient_phone text, status text not null default 'OPEN' check(status in('OPEN','FULFILLED','CANCELLED','EXPIRED')),
 created_at timestamptz not null default now()
);
create index if not exists pharmacies_location_gix on public.pharmacies using gist(location);
create index if not exists inventory_medicine_idx on public.pharmacy_inventory(medicine_id);
create index if not exists alerts_open_idx on public.demand_alerts(created_at desc) where status='OPEN';
alter table public.pharmacies enable row level security;
alter table public.medicines enable row level security;
alter table public.pharmacy_inventory enable row level security;
alter table public.demand_alerts enable row level security;
drop policy if exists "Public reads verified pharmacies" on public.pharmacies;
create policy "Public reads verified pharmacies" on public.pharmacies for select to anon,authenticated using(is_verified);
drop policy if exists "Public reads medicines" on public.medicines;
create policy "Public reads medicines" on public.medicines for select to anon,authenticated using(true);
drop policy if exists "Public reads inventory" on public.pharmacy_inventory;
create policy "Public reads inventory" on public.pharmacy_inventory for select to anon,authenticated using(true);
drop policy if exists "Public reads open alerts" on public.demand_alerts;
create policy "Public reads open alerts" on public.demand_alerts for select to anon,authenticated using(status='OPEN');
drop policy if exists "Public submits anonymous alerts" on public.demand_alerts;
create policy "Public submits anonymous alerts" on public.demand_alerts for insert to anon,authenticated with check(status='OPEN' and patient_phone is null);
grant usage on schema public to anon,authenticated;
grant select on public.pharmacies,public.medicines,public.pharmacy_inventory,public.demand_alerts to anon,authenticated;
grant insert(medicine_query,neighborhood,status) on public.demand_alerts to anon,authenticated;
do $$ begin alter publication supabase_realtime add table public.pharmacy_inventory; exception when duplicate_object then null; when undefined_object then null; end $$;
-- Public business listings. All rows are unverified; confirm identity, hours, coordinates and authorization before use.
insert into public.pharmacies(name,neighborhood,address,lat,lng,phone,whatsapp_number,open_time,close_time,is_verified) values
('Waqas Pharmacy','Dabgari Gardens','Dabgari Garden Chowk, Peshawar',34.0063,71.5751,'+923349238785','+923349238785','07:00','00:00',false),
('London Pharmacy','Dabgari Gardens','Dabgari Gardens, Peshawar',34.0067,71.5744,null,null,null,null,false),
('Lady Reading Hospital Pharmacy','Dabgari Gardens','Soekarno Road, Peshawar',34.0079,71.5728,'+92919211441',null,null,null,false),
('Green Medical Store','Dabgari Gardens','Khyber Bazar, Peshawar',34.0060,71.5740,'+92912550373',null,null,null,false),
('HMC Pharmacy','Hayatabad Phase 4','Hayatabad Medical Complex, Phase 4, Peshawar',33.9939,71.4369,null,null,'00:00','23:59',false),
('Brothers Pharmacy','Hayatabad Phase 4','MSK Plaza, opposite HMC, Phase 4, Peshawar',33.9942,71.4360,null,null,null,null,false),
('Drug Bank Medical Store','Hayatabad Phase 4','Medical Complex, Phase 4, Peshawar',33.9940,71.4374,null,null,null,null,false),
('Life Care Pharmacy','Hayatabad Phase 5','Hayatabad Phase 5, Peshawar',33.9874,71.4382,null,null,null,null,false),
('Pak Pharmacy & Clinic','Hayatabad Phase 5','Hayatabad Phase 5, Peshawar',33.9883,71.4412,null,null,null,null,false),
('Green Plus Pharmacie','University Road','Tehkal Payan Stop, University Road, Peshawar',34.0024,71.4890,'+923219802757','+923219802757',null,null,false)
on conflict do nothing;
-- Verified DRAP PharmaPrice Index product/pack snapshots (23 Jul 2026). A null price explicitly
-- means the exact brand and pack must be checked in DRAP before any ceiling is shown.
insert into public.medicines(brand_name,generic_formula,category,pack_size,drap_mrp_pkr,drap_effective_from,drap_source) values
('Panadol Tablets 500mg','Paracetamol 500mg','Pain relief','200 tablets',762.93,'2026-07-23','https://e.dra.gov.pk/public/price'),
('Children''s Panadol Liquid','Paracetamol','Pediatric','60 ml',77.63,'2026-07-23','https://e.dra.gov.pk/public/price'),
('Augmentin Tablets 625mg','Amoxicillin 500mg + Clavulanate 125mg','Antibiotic','6 tablets',301.78,'2026-07-23','https://e.dra.gov.pk/public/price'),
('Augmentin Suspension 156.25mg','Amoxicillin + Clavulanate','Pediatric antibiotic','60 ml',196.89,'2026-07-23','https://e.dra.gov.pk/public/price'),
('Panadol Extend 665mg','Paracetamol 665mg','Pain relief','20 tablets',160.57,'2026-07-23','https://e.dra.gov.pk/public/price'),
('Brufen 400mg','Ibuprofen 400mg','Pain relief','20 tablets',null,null,'Verify exact pack at DRAP PharmaPrice Index'),
('Calpol Suspension','Paracetamol','Pediatric','120 ml',null,null,'Verify exact pack at DRAP PharmaPrice Index'),
('Risek 20mg','Omeprazole 20mg','Gastrointestinal','14 capsules',null,null,'Verify exact pack at DRAP PharmaPrice Index'),
('Glucophage 500mg','Metformin 500mg','Diabetes','50 tablets',null,null,'Verify exact pack at DRAP PharmaPrice Index'),
('Concor 5mg','Bisoprolol 5mg','Cardiac','30 tablets',null,null,'Verify exact pack at DRAP PharmaPrice Index'),
('Norvasc 5mg','Amlodipine 5mg','Cardiac','20 tablets',null,null,'Verify exact pack at DRAP PharmaPrice Index'),
('Ventolin Inhaler','Salbutamol 100mcg/dose','Respiratory','200 doses',null,null,'Verify exact pack at DRAP PharmaPrice Index'),
('Cefixime 100mg/5ml','Cefixime','Pediatric antibiotic','60 ml',null,null,'Verify exact pack at DRAP PharmaPrice Index'),
('Mixtard 30/70','Human insulin 30/70','Diabetes','10 ml vial',null,null,'Verify exact pack at DRAP PharmaPrice Index'),
('Adrenaline Injection 1mg/ml','Epinephrine 1mg/ml','Emergency','1 ampoule',null,null,'Verify exact pack at DRAP PharmaPrice Index')
on conflict(brand_name,pack_size) do nothing;
commit;
