-- 005_taste_summary.sql
-- Feature 1 (Taste Summary): adds lazy-cached taste description columns
-- to creative_profiles. Two nullable columns — taste_summary stores the
-- cached one-sentence summary; taste_updated_at tracks when it was last
-- generated so the Profile page can decide whether to regenerate.
--
-- Safe to run multiple times (IF NOT EXISTS).

ALTER TABLE creative_profiles
  ADD COLUMN IF NOT EXISTS taste_summary    TEXT        DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS taste_updated_at TIMESTAMPTZ DEFAULT NULL;
