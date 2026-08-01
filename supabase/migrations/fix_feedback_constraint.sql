-- supabase/migrations/fix_feedback_constraint.sql
-- Adds a unique constraint on (image_id, user_id) to the feedback table.
-- This allows proper upsert behaviour if needed in future.
-- Run this in: Supabase Dashboard → SQL Editor → New query → Run

alter table public.feedback
  drop constraint if exists feedback_image_user_unique;

alter table public.feedback
  add constraint feedback_image_user_unique unique (image_id, user_id);
