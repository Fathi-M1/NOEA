-- ============================================================
-- NOEA — Migration 004: Supabase Storage Buckets
-- ============================================================

-- Create storage buckets
insert into storage.buckets (id, name, public)
values
  ('generated',   'generated',   false),
  ('references',  'references',  false),
  ('avatars',     'avatars',     true)
on conflict (id) do nothing;

-- ============================================================
-- STORAGE RLS POLICIES
-- ============================================================

-- GENERATED images — owner only
create policy "Owner can upload generated images"
  on storage.objects for insert
  with check (
    bucket_id = 'generated'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Owner can view generated images"
  on storage.objects for select
  using (
    bucket_id = 'generated'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Owner can delete generated images"
  on storage.objects for delete
  using (
    bucket_id = 'generated'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- REFERENCES — owner only
create policy "Owner can upload reference images"
  on storage.objects for insert
  with check (
    bucket_id = 'references'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Owner can view reference images"
  on storage.objects for select
  using (
    bucket_id = 'references'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Owner can delete reference images"
  on storage.objects for delete
  using (
    bucket_id = 'references'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- AVATARS — public read, owner write
create policy "Avatars are publicly viewable"
  on storage.objects for select
  using (bucket_id = 'avatars');

create policy "Owner can upload their avatar"
  on storage.objects for insert
  with check (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Owner can update their avatar"
  on storage.objects for update
  using (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
