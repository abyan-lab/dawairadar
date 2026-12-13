begin;

alter table public.city_requests
  drop constraint city_requests_city_check,
  add constraint city_requests_city_check
    check (char_length(btrim(city)) between 2 and 80 and city !~ '[[:cntrl:]]');

update public.pharmacies
set partner_token = gen_random_uuid()::text
where status = 'active' and partner_token is null;

commit;
