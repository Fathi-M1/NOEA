-- ============================================================
-- NOEA — Emergency Fix: Backfill missing public.users rows
-- and repair the handle_new_user trigger.
--
-- Run this ENTIRE script in:
-- Supabase Dashboard → SQL Editor → New query → paste → Run
-- ============================================================

-- ── Step 1: Backfill ALL existing auth.users who have no public.users row ──
-- This fixes your current account and any others created before the trigger.
insert into public.users (id, email, created_at, updated_at)
select
  au.id,
  au.email,
  au.created_at,
  now()
from auth.users au
where not exists (
  select 1 from public.users pu where pu.id = au.id
)
on conflict (id) do nothing;

-- ── Step 2: Replace the trigger function with a corrected version ──
-- The original used `set search_path = ''` which prevented `public.users`
-- from being found by its short name. We fix this by using the full
-- schema-qualified table name.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.users (id, email, created_at, updated_at)
  values (new.id, new.email, now(), now())
  on conflict (id) do nothing;
  return new;
end;
$$;

-- ── Step 3: Re-create the trigger to make sure it is active ──
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute procedure public.handle_new_user();

-- ── Step 4: Verify — this should return rows for all your auth users ──
select
  au.id,
  au.email,
  case when pu.id is not null then 'OK ✓' else 'MISSING ✗' end as users_row_status
from auth.users au
left join public.users pu on pu.id = au.id
order by au.created_at desc;
