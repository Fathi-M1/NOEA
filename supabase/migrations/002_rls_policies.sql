-- ============================================================
-- NOEA — Migration 002: Row Level Security Policies
-- ============================================================
-- Every table is scoped to the authenticated user.
-- Users can only access their own data.
-- ============================================================

-- Enable RLS on all tables
alter table public.users               enable row level security;
alter table public.projects            enable row level security;
alter table public.creative_briefs     enable row level security;
alter table public.prompt_history      enable row level security;
alter table public.generated_images    enable row level security;
alter table public.feedback            enable row level security;
alter table public.creative_profiles   enable row level security;
alter table public.signature_memory    enable row level security;
alter table public.session_analytics   enable row level security;

-- ============================================================
-- USERS
-- ============================================================
create policy "Users can view their own profile"
  on public.users for select
  using (auth.uid() = id);

create policy "Users can update their own profile"
  on public.users for update
  using (auth.uid() = id);

-- ============================================================
-- PROJECTS
-- ============================================================
create policy "Users can view their own projects"
  on public.projects for select
  using (auth.uid() = user_id);

create policy "Users can insert their own projects"
  on public.projects for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own projects"
  on public.projects for update
  using (auth.uid() = user_id);

create policy "Users can delete their own projects"
  on public.projects for delete
  using (auth.uid() = user_id);

-- ============================================================
-- CREATIVE_BRIEFS
-- Scoped via projects.user_id join
-- ============================================================
create policy "Users can view briefs on their own projects"
  on public.creative_briefs for select
  using (
    exists (
      select 1 from public.projects
      where projects.id = creative_briefs.project_id
        and projects.user_id = auth.uid()
    )
  );

create policy "Users can insert briefs on their own projects"
  on public.creative_briefs for insert
  with check (
    exists (
      select 1 from public.projects
      where projects.id = creative_briefs.project_id
        and projects.user_id = auth.uid()
    )
  );

create policy "Users can update briefs on their own projects"
  on public.creative_briefs for update
  using (
    exists (
      select 1 from public.projects
      where projects.id = creative_briefs.project_id
        and projects.user_id = auth.uid()
    )
  );

-- ============================================================
-- PROMPT_HISTORY
-- Scoped via projects.user_id join
-- ============================================================
create policy "Users can view prompt history on their own projects"
  on public.prompt_history for select
  using (
    exists (
      select 1 from public.projects
      where projects.id = prompt_history.project_id
        and projects.user_id = auth.uid()
    )
  );

create policy "Users can insert prompt history on their own projects"
  on public.prompt_history for insert
  with check (
    exists (
      select 1 from public.projects
      where projects.id = prompt_history.project_id
        and projects.user_id = auth.uid()
    )
  );

-- ============================================================
-- GENERATED_IMAGES
-- Scoped via projects.user_id join
-- ============================================================
create policy "Users can view images on their own projects"
  on public.generated_images for select
  using (
    exists (
      select 1 from public.projects
      where projects.id = generated_images.project_id
        and projects.user_id = auth.uid()
    )
  );

create policy "Users can insert images on their own projects"
  on public.generated_images for insert
  with check (
    exists (
      select 1 from public.projects
      where projects.id = generated_images.project_id
        and projects.user_id = auth.uid()
    )
  );

create policy "Users can update images on their own projects"
  on public.generated_images for update
  using (
    exists (
      select 1 from public.projects
      where projects.id = generated_images.project_id
        and projects.user_id = auth.uid()
    )
  );

-- ============================================================
-- FEEDBACK
-- Direct user_id column — efficient RLS
-- ============================================================
create policy "Users can view their own feedback"
  on public.feedback for select
  using (auth.uid() = user_id);

create policy "Users can insert their own feedback"
  on public.feedback for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own feedback"
  on public.feedback for update
  using (auth.uid() = user_id);

create policy "Users can delete their own feedback"
  on public.feedback for delete
  using (auth.uid() = user_id);

-- ============================================================
-- CREATIVE_PROFILES
-- ============================================================
create policy "Users can view their own creative profile"
  on public.creative_profiles for select
  using (auth.uid() = user_id);

create policy "Users can insert their own creative profile"
  on public.creative_profiles for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own creative profile"
  on public.creative_profiles for update
  using (auth.uid() = user_id);

-- ============================================================
-- SIGNATURE_MEMORY
-- ============================================================
create policy "Users can view their own signature memory"
  on public.signature_memory for select
  using (auth.uid() = user_id);

create policy "Users can insert their own signature memory"
  on public.signature_memory for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own signature memory"
  on public.signature_memory for update
  using (auth.uid() = user_id);

-- ============================================================
-- SESSION_ANALYTICS
-- ============================================================
create policy "Users can view their own analytics"
  on public.session_analytics for select
  using (auth.uid() = user_id);

create policy "Users can insert their own analytics"
  on public.session_analytics for insert
  with check (auth.uid() = user_id);
