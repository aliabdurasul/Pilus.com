-- Phase 2.6.3 — AI Image Creative Engine
-- Extends the generation job type check to include image generation.
-- Additive-safe: existing rows ('text_generation') remain valid under the
-- extended constraint. No existing data is modified.
--
-- NOT APPLIED TO PRODUCTION YET — requires separate owner approval.

alter table public.generation_jobs
  drop constraint if exists generation_jobs_job_type_check;

alter table public.generation_jobs
  add constraint generation_jobs_job_type_check
  check (job_type in ('text_generation', 'image_generation'));
