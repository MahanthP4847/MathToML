-- Math-to-ML Bridge: Production Online Pilot Schema & RLS Policies (Spec §10.1-10.2)
-- Run this entire script in Supabase Dashboard -> SQL Editor on a fresh project.
-- Enforces Row Level Security (RLS) owner isolation on every personal table and
-- uses narrowly scoped SECURITY DEFINER RPCs (SET search_path = '') for authoritative scoring.

-- 1. Profiles (1-to-1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Student',
  year text not null default 'Year 2',
  semester text not null default 'Semester 3 (Provisional)',
  subject_id text not null default 'aiml-math-bridge-demo',
  preferences jsonb not null default '{"formatPreferences":["no-preference"]}'::jsonb,
  timing_mode text not null default 'standard' check (timing_mode in ('standard', 'extended', 'untimed')),
  completed_onboarding boolean not null default false,
  ai_consent_accepted boolean not null default false,
  timezone text not null default 'Asia/Kolkata',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Automatically provision a profile row whenever a new Supabase Auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Assessment Attempts (Quiz 1 & Quiz 2 — server-authoritative scoring)
create table if not exists public.assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id text not null,
  subject_id text not null default 'aiml-math-bridge-demo',
  kind text not null check (kind in ('quiz1', 'quiz2')),
  form_id text not null,
  content_version text not null,
  status text not null check (status in ('created', 'active', 'submitted', 'expired', 'abandoned')),
  timing_mode text not null check (timing_mode in ('standard', 'extended', 'untimed')),
  started_at timestamptz not null default now(),
  deadline_at timestamptz,
  submitted_at timestamptz,
  score integer,
  total integer not null,
  evidence jsonb,
  submitted_via text check (submitted_via in ('manual', 'timeout'))
);

alter table public.assessment_attempts enable row level security;

-- Owner can read own attempts; direct INSERT/UPDATE on score/status is intentionally blocked.
-- Creation and finalization go exclusively through validated RPCs below.
drop policy if exists attempts_select_own on public.assessment_attempts;
create policy attempts_select_own on public.assessment_attempts
  for select to authenticated using ((select auth.uid()) = user_id);

-- 3. Attempt Answers (saved per selection while attempt is active and before deadline)
create table if not exists public.attempt_answers (
  attempt_id uuid not null references public.assessment_attempts(id) on delete cascade,
  question_id text not null,
  selected_option integer,
  is_uncertain boolean not null default false,
  answered_at timestamptz not null default now(),
  primary key (attempt_id, question_id)
);

alter table public.attempt_answers enable row level security;

drop policy if exists attempt_answers_select_own on public.attempt_answers;
create policy attempt_answers_select_own on public.attempt_answers
  for select to authenticated using (
    exists (
      select 1 from public.assessment_attempts a
      where a.id = attempt_id and a.user_id = (select auth.uid())
    )
  );

drop policy if exists attempt_answers_write_active_own on public.attempt_answers;
create policy attempt_answers_write_active_own on public.attempt_answers
  for insert to authenticated with check (
    exists (
      select 1 from public.assessment_attempts a
      where a.id = attempt_id
        and a.user_id = (select auth.uid())
        and a.status = 'active'
        and (a.deadline_at is null or now() <= a.deadline_at)
    )
  );

drop policy if exists attempt_answers_update_active_own on public.attempt_answers;
create policy attempt_answers_update_active_own on public.attempt_answers
  for update to authenticated
  using (
    exists (
      select 1 from public.assessment_attempts a
      where a.id = attempt_id
        and a.user_id = (select auth.uid())
        and a.status = 'active'
        and (a.deadline_at is null or now() <= a.deadline_at)
    )
  )
  with check (
    exists (
      select 1 from public.assessment_attempts a
      where a.id = attempt_id
        and a.user_id = (select auth.uid())
        and a.status = 'active'
        and (a.deadline_at is null or now() <= a.deadline_at)
    )
  );

-- 4. Learning Progress (resume state & repair unit checkboxes — not a mastery claim)
create table if not exists public.learning_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id text not null,
  subject_id text not null default 'aiml-math-bridge-demo',
  content_version text not null default 'v1.0',
  unit_id text not null,
  state text not null check (state in ('visited', 'reviewed', 'dismissed')),
  last_position jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, topic_id, unit_id)
);

alter table public.learning_progress enable row level security;

drop policy if exists learning_progress_own on public.learning_progress;
create policy learning_progress_own on public.learning_progress
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 5. Daily Quests (one official assignment per user per Asia/Kolkata date)
create table if not exists public.daily_quests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  quest_date date not null,
  timezone text not null default 'Asia/Kolkata',
  topic_id text not null,
  question_id text not null,
  version text not null default 'v1.0',
  timing_mode text not null default 'standard' check (timing_mode in ('standard', 'extended', 'untimed')),
  duration_seconds integer not null default 300,
  status text not null check (status in ('available', 'in_progress', 'completed', 'expired', 'skipped')),
  started_at timestamptz,
  deadline_at timestamptz,
  selected_option integer,
  is_correct boolean,
  completed_at timestamptz,
  unique (user_id, quest_date)
);

alter table public.daily_quests enable row level security;

drop policy if exists daily_quests_select_own on public.daily_quests;
create policy daily_quests_select_own on public.daily_quests
  for select to authenticated using ((select auth.uid()) = user_id);

-- 6. Narrowly Scoped SECURITY DEFINER RPCs (Atomic, Owner-Verified, Safe search_path)

create or replace function public.start_assessment_attempt(
  p_topic_id text,
  p_kind text,
  p_form_id text,
  p_content_version text,
  p_timing_mode text,
  p_total integer,
  p_duration_seconds integer
)
returns public.assessment_attempts
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_deadline timestamptz;
  v_row public.assessment_attempts;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  v_deadline := case
    when p_timing_mode = 'untimed' then null
    else now() + make_interval(secs => greatest(1, p_duration_seconds))
  end;

  insert into public.assessment_attempts (
    user_id, topic_id, kind, form_id, content_version,
    status, timing_mode, started_at, deadline_at, total
  )
  values (
    v_uid, p_topic_id, p_kind, p_form_id, p_content_version,
    'active', p_timing_mode, now(), v_deadline, p_total
  )
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.start_assessment_attempt(text, text, text, text, text, integer, integer) from public;
grant execute on function public.start_assessment_attempt(text, text, text, text, text, integer, integer) to authenticated;

create or replace function public.finalize_assessment_attempt(
  p_attempt_id uuid,
  p_score integer,
  p_evidence jsonb,
  p_submitted_via text,
  p_terminal_status text
)
returns public.assessment_attempts
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.assessment_attempts;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if p_terminal_status not in ('submitted', 'expired', 'abandoned') then
    raise exception 'Invalid terminal status';
  end if;

  update public.assessment_attempts
  set
    status = p_terminal_status,
    score = p_score,
    evidence = p_evidence,
    submitted_via = p_submitted_via,
    submitted_at = now()
  where id = p_attempt_id
    and user_id = v_uid
    and status = 'active'
  returning * into v_row;

  if v_row.id is null then
    -- Idempotent return if already finalized by owner
    select * into v_row
    from public.assessment_attempts
    where id = p_attempt_id and user_id = v_uid;
  end if;

  return v_row;
end;
$$;

revoke all on function public.finalize_assessment_attempt(uuid, integer, jsonb, text, text) from public;
grant execute on function public.finalize_assessment_attempt(uuid, integer, jsonb, text, text) to authenticated;

create or replace function public.upsert_daily_quest_state(
  p_quest_date date,
  p_timezone text,
  p_topic_id text,
  p_question_id text,
  p_version text,
  p_timing_mode text,
  p_duration_seconds integer,
  p_status text,
  p_selected_option integer,
  p_is_correct boolean
)
returns public.daily_quests
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_deadline timestamptz;
  v_row public.daily_quests;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  v_deadline := case
    when p_status = 'in_progress' and p_timing_mode <> 'untimed'
      then now() + make_interval(secs => greatest(1, p_duration_seconds))
    else null
  end;

  insert into public.daily_quests (
    user_id, quest_date, timezone, topic_id, question_id, version,
    timing_mode, duration_seconds, status, started_at, deadline_at,
    selected_option, is_correct, completed_at
  )
  values (
    v_uid, p_quest_date, p_timezone, p_topic_id, p_question_id, p_version,
    p_timing_mode, p_duration_seconds, p_status,
    case when p_status = 'in_progress' then now() else null end,
    v_deadline,
    p_selected_option,
    p_is_correct,
    case when p_status in ('completed', 'expired', 'skipped') then now() else null end
  )
  on conflict (user_id, quest_date) do update
  set
    timing_mode = case
      when public.daily_quests.status in ('completed', 'expired', 'skipped') then public.daily_quests.timing_mode
      else excluded.timing_mode
    end,
    duration_seconds = case
      when public.daily_quests.status in ('completed', 'expired', 'skipped') then public.daily_quests.duration_seconds
      else excluded.duration_seconds
    end,
    status = case
      when public.daily_quests.status in ('completed', 'expired', 'skipped') then public.daily_quests.status
      else excluded.status
    end,
    started_at = coalesce(public.daily_quests.started_at, excluded.started_at),
    deadline_at = coalesce(public.daily_quests.deadline_at, excluded.deadline_at),
    selected_option = case
      when public.daily_quests.status in ('completed', 'expired', 'skipped') then public.daily_quests.selected_option
      else excluded.selected_option
    end,
    is_correct = case
      when public.daily_quests.status in ('completed', 'expired', 'skipped') then public.daily_quests.is_correct
      else excluded.is_correct
    end,
    completed_at = coalesce(public.daily_quests.completed_at, excluded.completed_at)
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.upsert_daily_quest_state(date, text, text, text, text, text, integer, text, integer, boolean) from public;
grant execute on function public.upsert_daily_quest_state(date, text, text, text, text, text, integer, text, integer, boolean) to authenticated;
