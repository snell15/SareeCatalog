-- Run in your EXISTING Supabase project after migration.sql.
-- Allows ONLY whitelisted admins to delete objects from the sarees bucket.
-- Keep your existing admin-only INSERT policy.
drop policy if exists "approved admins delete saree images" on storage.objects;
create policy "approved admins delete saree images"
on storage.objects for delete to authenticated
using (
  bucket_id = 'sarees'
  and exists (select 1 from public.admins where user_id = (select auth.uid()))
);
-- Supabase Storage remove() also needs SELECT access to locate objects.
drop policy if exists "approved admins read saree objects" on storage.objects;
create policy "approved admins read saree objects"
on storage.objects for select to authenticated
using (
  bucket_id = 'sarees'
  and exists (select 1 from public.admins where user_id = (select auth.uid()))
);
