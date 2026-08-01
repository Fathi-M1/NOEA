-- ============================================================
-- NOEA — Full Schema (run this entire file in Supabase SQL Editor)
-- Dashboard → SQL Editor → New query → paste → Run
-- ============================================================

-- ============================================================
-- 001: INITIAL SCHEMA
-- ============================================================

-- USERS
create table if not exists public.users (
  id           uuid primary key references auth.users(id) on delete cascade,
  email        text not null,
  display_name text,
  avatar_url   text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer
as $$
begin
  insert into public.users (id, email, created_at, updated_at)
  values (new.id, new.email, now(), now())
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

create trigger users_set_updated_at
  before update on public.users
  for each row execute procedure public.set_updated_at();

-- PROJECTS
do $$ begin
  create type public.project_status as enum ('draft','active','completed','archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.project_phase as enum ('sense','sample','shape','stage','complete');
exception when duplicate_object then null; end $$;

create table if not exists public.projects (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.users(id) on delete cascade,
  title         text not null default 'Untitled Project',
  description   text,
  status        public.project_status not null default 'draft',
  current_phase public.project_phase  not null default 'sense',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create trigger projects_set_updated_at
  before update on public.projects
  for each row execute procedure public.set_updated_at();

-- CREATIVE_BRIEFS
create table if not exists public.creative_briefs (
  id                   uuid primary key default gen_random_uuid(),
  project_id           uuid not null references public.projects(id) on delete cascade,
  goal                 text not null default '',
  mood                 text not null default '',
  style                text not null default '',
  theme                text not null default '',
  composition          text not null default '',
  palette              text not null default '',
  constraints          jsonb not null default '[]',
  reference_image_urls jsonb not null default '[]',
  enhanced_prompt      text not null default '',
  signature_context    jsonb,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create trigger creative_briefs_set_updated_at
  before update on public.creative_briefs
  for each row execute procedure public.set_updated_at();

-- PROMPT_HISTORY
create table if not exists public.prompt_history (
  id                uuid primary key default gen_random_uuid(),
  project_id        uuid not null references public.projects(id) on delete cascade,
  original_prompt   text not null default '',
  enhanced_prompt   text not null default '',
  granite_reasoning text,
  granite_model     text not null default 'ibm/granite-3-3-8b-instruct',
  created_at        timestamptz not null default now()
);

-- GENERATED_IMAGES
create table if not exists public.generated_images (
  id                uuid primary key default gen_random_uuid(),
  project_id        uuid not null references public.projects(id) on delete cascade,
  prompt_id         uuid references public.prompt_history(id) on delete set null,
  image_url         text not null,
  provider          text not null default 'fal-ai',
  model             text not null default 'fal-ai/flux-pro/kontext',
  seed              bigint,
  width             integer not null default 1024,
  height            integer not null default 1024,
  is_selected       boolean not null default false,
  generation_params jsonb not null default '{}',
  phase             public.project_phase not null default 'sample',
  created_at        timestamptz not null default now()
);

-- FEEDBACK
create table if not exists public.feedback (
  id         uuid primary key default gen_random_uuid(),
  image_id   uuid not null references public.generated_images(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id    uuid not null references public.users(id) on delete cascade,
  liked      boolean,
  favorited  boolean not null default false,
  rating     smallint check (rating >= 1 and rating <= 5),
  notes      text,
  created_at timestamptz not null default now()
);

-- CREATIVE_PROFILES
create table if not exists public.creative_profiles (
  user_id                 uuid primary key references public.users(id) on delete cascade,
  style_preferences       jsonb not null default '[]',
  theme_preferences       jsonb not null default '[]',
  color_preferences       jsonb not null default '[]',
  composition_preferences jsonb not null default '[]',
  mood_preferences        jsonb not null default '[]',
  constraint_preferences  jsonb not null default '[]',
  signature_strength      float not null default 0.0,
  updated_at              timestamptz not null default now()
);

create trigger creative_profiles_set_updated_at
  before update on public.creative_profiles
  for each row execute procedure public.set_updated_at();

-- SIGNATURE_MEMORY
do $$ begin
  create type public.signature_category as enum
    ('style','mood','theme','composition','palette','constraint');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.signature_source as enum
    ('like','favorite','selection','regeneration_skip','rating','note');
exception when duplicate_object then null; end $$;

create table if not exists public.signature_memory (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.users(id) on delete cascade,
  project_id     uuid references public.projects(id) on delete set null,
  image_id       uuid references public.generated_images(id) on delete set null,
  category       public.signature_category not null,
  observation    text not null,
  weight         float not null default 0.5 check (weight >= 0 and weight <= 1),
  evidence_count integer not null default 1,
  confidence     float not null default 0.0 check (confidence >= 0 and confidence <= 1),
  last_seen      timestamptz not null default now(),
  source         public.signature_source not null,
  created_at     timestamptz not null default now()
);

-- SESSION_ANALYTICS
do $$ begin
  create type public.analytics_event as enum (
    'phase_entered','phase_duration','regeneration_count',
    'image_selected','feedback_given','signature_saved','signature_growth'
  );
exception when duplicate_object then null; end $$;

create table if not exists public.session_analytics (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  event      public.analytics_event not null,
  phase      public.project_phase,
  value_ms   bigint,
  value_int  integer,
  metadata   jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- ============================================================
-- 002: ROW LEVEL SECURITY
-- ============================================================
alter table public.users             enable row level security;
alter table public.projects          enable row level security;
alter table public.creative_briefs   enable row level security;
alter table public.prompt_history    enable row level security;
alter table public.generated_images  enable row level security;
alter table public.feedback          enable row level security;
alter table public.creative_profiles enable row level security;
alter table public.signature_memory  enable row level security;
alter table public.session_analytics enable row level security;

-- users
create policy "users_select_own" on public.users for select using (auth.uid() = id);
create policy "users_update_own" on public.users for update using (auth.uid() = id);

-- projects
create policy "projects_select_own" on public.projects for select using (auth.uid() = user_id);
create policy "projects_insert_own" on public.projects for insert with check (auth.uid() = user_id);
create policy "projects_update_own" on public.projects for update using (auth.uid() = user_id);
create policy "projects_delete_own" on public.projects for delete using (auth.uid() = user_id);

-- creative_briefs (via projects join)
create policy "briefs_select_own" on public.creative_briefs for select
  using (exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid()));
create policy "briefs_insert_own" on public.creative_briefs for insert
  with check (exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid()));
create policy "briefs_update_own" on public.creative_briefs for update
  using (exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid()));

-- prompt_history (via projects join)
create policy "prompts_select_own" on public.prompt_history for select
  using (exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid()));
create policy "prompts_insert_own" on public.prompt_history for insert
  with check (exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid()));

-- generated_images (via projects join)
create policy "images_select_own" on public.generated_images for select
  using (exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid()));
create policy "images_insert_own" on public.generated_images for insert
  with check (exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid()));
create policy "images_update_own" on public.generated_images for update
  using (exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid()));

-- feedback (direct user_id)
create policy "feedback_select_own" on public.feedback for select  using (auth.uid() = user_id);
create policy "feedback_insert_own" on public.feedback for insert  with check (auth.uid() = user_id);
create policy "feedback_update_own" on public.feedback for update  using (auth.uid() = user_id);
create policy "feedback_delete_own" on public.feedback for delete  using (auth.uid() = user_id);

-- creative_profiles
create policy "profiles_select_own" on public.creative_profiles for select using (auth.uid() = user_id);
create policy "profiles_insert_own" on public.creative_profiles for insert with check (auth.uid() = user_id);
create policy "profiles_update_own" on public.creative_profiles for update using (auth.uid() = user_id);

-- signature_memory
create policy "sig_select_own" on public.signature_memory for select using (auth.uid() = user_id);
create policy "sig_insert_own" on public.signature_memory for insert with check (auth.uid() = user_id);
create policy "sig_update_own" on public.signature_memory for update using (auth.uid() = user_id);

-- session_analytics
create policy "analytics_select_own" on public.session_analytics for select using (auth.uid() = user_id);
create policy "analytics_insert_own" on public.session_analytics for insert with check (auth.uid() = user_id);

-- ============================================================
-- 003: INDEXES
-- ============================================================
create index if not exists idx_projects_user_id        on public.projects(user_id);
create index if not exists idx_projects_status          on public.projects(status);
create index if not exists idx_projects_updated_at      on public.projects(updated_at desc);
create index if not exists idx_creative_briefs_proj     on public.creative_briefs(project_id);
create index if not exists idx_prompt_history_proj      on public.prompt_history(project_id);
create index if not exists idx_images_project_id        on public.generated_images(project_id);
create index if not exists idx_images_is_selected       on public.generated_images(is_selected) where is_selected = true;
create index if not exists idx_images_prompt_id         on public.generated_images(prompt_id);
create index if not exists idx_feedback_image_id        on public.feedback(image_id);
create index if not exists idx_feedback_user_id         on public.feedback(user_id);
create index if not exists idx_feedback_project_id      on public.feedback(project_id);
create index if not exists idx_sig_mem_user_id          on public.signature_memory(user_id);
create index if not exists idx_sig_mem_user_category    on public.signature_memory(user_id, category, confidence desc);
create index if not exists idx_analytics_project_id     on public.session_analytics(project_id);
create index if not exists idx_analytics_user_event     on public.session_analytics(user_id, event);

-- ============================================================
-- 004: STORAGE BUCKETS
-- ============================================================
insert into storage.buckets (id, name, public)
values
  ('generated',  'generated',  false),
  ('references', 'references', false),
  ('avatars',    'avatars',    true)
on conflict (id) do nothing;

-- Storage RLS
create policy "generated_insert_own" on storage.objects for insert
  with check (bucket_id = 'generated' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "generated_select_own" on storage.objects for select
  using (bucket_id = 'generated' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "generated_delete_own" on storage.objects for delete
  using (bucket_id = 'generated' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "references_insert_own" on storage.objects for insert
  with check (bucket_id = 'references' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "references_select_own" on storage.objects for select
  using (bucket_id = 'references' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "avatars_public_select" on storage.objects for select using (bucket_id = 'avatars');
create policy "avatars_insert_own" on storage.objects for insert
  with check (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);
