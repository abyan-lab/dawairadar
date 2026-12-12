begin;
revoke insert, update, delete on table public.pharmacies from anon;
revoke insert, update, delete on table public.medicines from anon;
revoke insert, update, delete on table public.pharmacy_inventory from anon;
grant select on table public.pharmacies, public.medicines, public.pharmacy_inventory to anon;
commit;
