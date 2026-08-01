-- ============================================================
-- NOEA — Migration 003: Performance Indexes
-- ============================================================

-- PROJECTS
create index if not exists idx_projects_user_id      on public.projects(user_id);
create index if not exists idx_projects_status        on public.projects(status);
create index if not exists idx_projects_current_phase on public.projects(current_phase);
create index if not exists idx_projects_updated_at    on public.projects(updated_at desc);

-- CREATIVE_BRIEFS
create index if not exists idx_creative_briefs_project_id on public.creative_briefs(project_id);

-- PROMPT_HISTORY
create index if not exists idx_prompt_history_project_id on public.prompt_history(project_id);
create index if not exists idx_prompt_history_created_at on public.prompt_history(created_at desc);

-- GENERATED_IMAGES
create index if not exists idx_generated_images_project_id  on public.generated_images(project_id);
create index if not exists idx_generated_images_is_selected on public.generated_images(is_selected) where is_selected = true;
create index if not exists idx_generated_images_phase        on public.generated_images(phase);
create index if not exists idx_generated_images_prompt_id    on public.generated_images(prompt_id);

-- FEEDBACK
create index if not exists idx_feedback_image_id   on public.feedback(image_id);
create index if not exists idx_feedback_user_id    on public.feedback(user_id);
create index if not exists idx_feedback_project_id on public.feedback(project_id);

-- CREATIVE_PROFILES
create index if not exists idx_creative_profiles_user_id on public.creative_profiles(user_id);

-- SIGNATURE_MEMORY
create index if not exists idx_signature_memory_user_id    on public.signature_memory(user_id);
create index if not exists idx_signature_memory_category   on public.signature_memory(category);
create index if not exists idx_signature_memory_confidence on public.signature_memory(confidence desc);
create index if not exists idx_signature_memory_user_category
  on public.signature_memory(user_id, category, confidence desc);

-- SESSION_ANALYTICS
create index if not exists idx_session_analytics_user_id    on public.session_analytics(user_id);
create index if not exists idx_session_analytics_project_id on public.session_analytics(project_id);
create index if not exists idx_session_analytics_event      on public.session_analytics(event);
create index if not exists idx_session_analytics_created_at on public.session_analytics(created_at desc);
