-- Additive personalization schema migration (safe to apply on top of 001_initial_schema.sql).
-- Adds concept-level learner profile and saved resources columns with owner-scoped RLS inherited from public.profiles,
-- and expands allowed assessment_attempts.kind to include initial_profile, topic_diagnostic, independent_check, practice.

alter table public.profiles
  add column if not exists learning_profile jsonb not null default '{}'::jsonb;

alter table public.profiles
  add column if not exists saved_resource_ids text[] not null default '{}'::text[];

alter table public.profiles
  alter column year set default 'Self-paced';

alter table public.profiles
  alter column semester set default 'General Track';

alter table public.profiles
  alter column subject_id set default 'math-to-ml-bridge';

alter table public.profiles
  alter column timing_mode set default 'untimed';

do $$
begin
  if exists (
    select 1
    from pg_constraint
    where conrelid = 'public.assessment_attempts'::regclass
      and contype = 'c'
      and conname = 'assessment_attempts_kind_check'
  ) then
    alter table public.assessment_attempts drop constraint assessment_attempts_kind_check;
  end if;
end $$;

alter table public.assessment_attempts
  add constraint assessment_attempts_kind_check
  check (kind in ('quiz1', 'quiz2', 'initial_profile', 'topic_diagnostic', 'independent_check', 'practice'));
