-- ============================================================
-- NOEA — Migration 001: Initial Schema
-- ============================================================
-- Tables:
--   users              → creator accounts (mirrors auth.users)
--   projects           → creative projects
--   creative_briefs    → the CreativeBrief contract per project
--   generated_images   → all fal.ai outputs
--   prompt_history     → every Granite reasoning call
--   feedback           → per-image creator reactions
--   creative_profiles  → current Signature state (1:1 with users)
--   signature_memory   → full historical Signature observations
--   session_analytics  → lightweight phase-event telemetry
-- ============================================================

-- ------------------------------------------------------------
-- USERS
-- Mirrors auth.users. Populated automatically via trigger.
-- ------------------------------------------------------------
create table if not exists public.users (
  id           uuid primary key references auth.users(id) on delete cascade,
  email        text not null,
  display_name text,
  avatar_url   text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Auto-create a users row when someone signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.users (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Auto-update updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger users_set_updated_at
  before update on public.users
  for each row execute procedure public.set_updated_at();

-- ------------------------------------------------------------
-- PROJECTS
-- ------------------------------------------------------------
create type public.project_status as enum ('draft', 'active', 'completed', 'archived');
create type public.project_phase  as enum ('sense', 'sample', 'shape', 'stage', 'complete');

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

-- ------------------------------------------------------------
-- CREATIVE_BRIEFS
-- One brief per project (updated in-place as the brief evolves).
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- PROMPT_HISTORY
-- Records every Granite reasoning call for a project.
-- ------------------------------------------------------------
create table if not exists public.prompt_history (
  id                uuid primary key default gen_random_uuid(),
  project_id        uuid not null references public.projects(id) on delete cascade,
  original_prompt   text not null default '',
  enhanced_prompt   text not null default '',
  granite_reasoning text,
  granite_model     text not null default 'ibm/granite-3-3-8b-instruct',
  created_at        timestamptz not null default now()
);

-- ------------------------------------------------------------
-- GENERATED_IMAGES
-- Every image produced by fal.ai, for every phase.
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- FEEDBACK
-- Creator reactions to individual generated images.
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- CREATIVE_PROFILES
-- Current Signature state — one row per user, updated in-place.
-- ------------------------------------------------------------
create table if not exists public.creative_profiles (
  user_id                uuid primary key references public.users(id) on delete cascade,
  style_preferences      jsonb not null default '[]',
  theme_preferences      jsonb not null default '[]',
  color_preferences      jsonb not null default '[]',
  composition_preferences jsonb not null default '[]',
  mood_preferences       jsonb not null default '[]',
  constraint_preferences jsonb not null default '[]',
  signature_strength     float not null default 0.0,
  updated_at             timestamptz not null default now()
);

create trigger creative_profiles_set_updated_at
  before update on public.creative_profiles
  for each row execute procedure public.set_updated_at();

-- ------------------------------------------------------------
-- SIGNATURE_MEMORY
-- Historical log of all Signature observations (never deleted).
-- ------------------------------------------------------------
create type public.signature_category as enum
  ('style', 'mood', 'theme', 'composition', 'palette', 'constraint');

create type public.signature_source as enum
  ('like', 'favorite', 'selection', 'regeneration_skip', 'rating', 'note');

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

-- ------------------------------------------------------------
-- SESSION_ANALYTICS
-- Lightweight phase-event telemetry. Fire-and-forget writes only.
-- ------------------------------------------------------------
create type public.analytics_event as enum (
  'phase_entered',
  'phase_duration',
  'regeneration_count',
  'image_selected',
  'feedback_given',
  'signature_saved',
  'signature_growth'
);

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
