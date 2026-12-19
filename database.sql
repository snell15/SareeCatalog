-- Fresh Supabase project only
create table public.admins(user_id uuid primary key references auth.users(id) on delete cascade);
create table public.products(id bigint generated always as identity primary key,name text not null,category text not null default 'Silk',price numeric(12,2) not null check(price>=0),old_price numeric(12,2) default 0,color text,description text,image_url text,badge text,active boolean not null default true,sold_out boolean not null default false,display_order integer not null default 100,created_at timestamptz default now());
alter table public.admins enable row level security;
alter table public.products enable row level security;
revoke all on public.admins from anon,authenticated;
revoke all on public.products from anon,authenticated;
grant select on public.products to anon;
grant select,insert,update,delete on public.products to authenticated;
grant usage,select on sequence public.products_id_seq to authenticated;
grant select on public.admins to authenticated;
create policy "public catalogue" on public.products for select to anon using(active=true);
create policy "admin reads" on public.products for select to authenticated using(exists(select 1 from public.admins where user_id=(select auth.uid())));
create policy "admin inserts" on public.products for insert to authenticated with check(exists(select 1 from public.admins where user_id=(select auth.uid())));
create policy "admin updates" on public.products for update to authenticated using(exists(select 1 from public.admins where user_id=(select auth.uid()))) with check(exists(select 1 from public.admins where user_id=(select auth.uid())));
create policy "admin deletes" on public.products for delete to authenticated using(exists(select 1 from public.admins where user_id=(select auth.uid())));
create policy "admin membership" on public.admins for select to authenticated using(user_id=(select auth.uid()));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('sarees','sarees',true,5242880,array['image/jpeg','image/png','image/webp']);
create policy "admin uploads sarees" on storage.objects for insert to authenticated with check(bucket_id='sarees' and exists(select 1 from public.admins where user_id=(select auth.uid())));
-- After creating your admin under Authentication > Users, run separately:
-- insert into public.admins(user_id) values ('YOUR-ADMIN-USER-UUID');
