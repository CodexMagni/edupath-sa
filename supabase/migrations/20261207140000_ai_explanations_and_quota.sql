-- ============================================================
-- EduPath SA – Admin-curated course matching and lean AI explanations
--
-- Adds:
--   * matching fields on courses (field_tags, summary_plain, career_outcomes)
--   * app_settings            – AI caps, AI on/off switch per action, matching weights
--   * ai_quota_usage          – per-learner daily AI counts (no direct access)
--   * course_match_explanations – cache of AI explanations, own rows only
--   * match_courses()         – rules-based matching (no AI), security invoker
--   * consume_ai_quota()      – atomic per-learner + global daily cap
--   * ai_usage_today()        – admin-only usage summary for the AI status card
--   * admin insert policy on course_verification_history
--
-- Non-destructive: only adds columns, tables, functions and policies.
-- Back up first (npm run db:backup), preview (npm run db:preview), then npm run db:push.
-- ============================================================

-- ------------------------------------------------------------
-- 1. Course columns used by the matcher and the explanation
--    (study_mode and last_verified_at already exist on courses)
-- ------------------------------------------------------------
alter table public.courses add column if not exists field_tags text[] not null default '{}';
alter table public.courses add column if not exists summary_plain text;
alter table public.courses add column if not exists career_outcomes text[] not null default '{}';

comment on column public.courses.field_tags is 'Lower-case field-of-study tags (e.g. engineering, computers) used for interest matching';
comment on column public.courses.summary_plain is 'Admin-written plain-language summary shown to learners (no AI call)';
comment on column public.courses.career_outcomes is 'Typical careers this course leads to';
comment on column public.courses.last_verified_at is 'When an admin last checked the official course page';

create index if not exists idx_courses_field_tags on public.courses using gin (field_tags);

-- ------------------------------------------------------------
-- 2. app_settings
-- ------------------------------------------------------------
create table if not exists public.app_settings (
  key         text primary key,
  value       jsonb not null,
  updated_at  timestamptz not null default now(),
  updated_by  uuid references public.profiles(id) on delete set null default auth.uid()
);

comment on table public.app_settings is 'Runtime settings: AI caps and switches, matching weights. Read by signed-in users, written by admins.';

alter table public.app_settings enable row level security;

drop policy if exists "Signed-in users can read app settings" on public.app_settings;
create policy "Signed-in users can read app settings"
  on public.app_settings for select
  to authenticated
  using (true);

drop policy if exists "Admins can manage app settings" on public.app_settings;
create policy "Admins can manage app settings"
  on public.app_settings for all
  to authenticated
  using (exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'system_admin')))
  with check (exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'system_admin')));

-- Placeholder caps: set them from the real limits shown for your key on the
-- AI Studio rate-limit page, leaving headroom for testing.
insert into public.app_settings (key, value) values
  ('ai_limits', '{
    "user_daily":   {"explain": 5,   "pathway": 2,  "follow-up": 5,   "course-match": 2,  "funding-status": 3,  "admin-draft": 20},
    "global_daily": {"explain": 200, "pathway": 50, "follow-up": 150, "course-match": 50, "funding-status": 50, "admin-draft": 50},
    "enabled":      {"explain": true, "pathway": true, "follow-up": true, "course-match": true, "funding-status": true, "admin-draft": false}
  }'::jsonb),
  ('match_weights', '{"interest": 40, "aps_margin": 25, "province": 15, "qualification": 10, "study_mode": 10}'::jsonb)
on conflict (key) do nothing;

-- ------------------------------------------------------------
-- 3. ai_quota_usage – changed only through consume_ai_quota()
-- ------------------------------------------------------------
create table if not exists public.ai_quota_usage (
  user_id  uuid not null references public.profiles(id) on delete cascade,
  day      date not null,
  action   text not null,
  count    int  not null default 0,
  primary key (user_id, day, action)
);

create index if not exists idx_ai_quota_usage_day_action on public.ai_quota_usage (day, action);

alter table public.ai_quota_usage enable row level security;
-- No policies on purpose: no direct reads or writes from the browser.
revoke all on public.ai_quota_usage from anon, authenticated;

-- ------------------------------------------------------------
-- 4. course_match_explanations – cached AI (or no-AI) explanations
-- ------------------------------------------------------------
create table if not exists public.course_match_explanations (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  course_id       uuid not null references public.courses(id) on delete cascade,
  input_hash      text not null,
  prompt_version  text not null,
  model           text,
  explanation     jsonb not null,
  created_at      timestamptz not null default now(),
  unique (user_id, course_id, input_hash, prompt_version)
);

comment on table public.course_match_explanations is 'Cache of course-fit explanations. Key: learner facts + course version + prompt version.';

create index if not exists idx_course_match_explanations_lookup
  on public.course_match_explanations (user_id, course_id);

alter table public.course_match_explanations enable row level security;

drop policy if exists "Learners read own explanations" on public.course_match_explanations;
create policy "Learners read own explanations"
  on public.course_match_explanations for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "Learners insert own explanations" on public.course_match_explanations;
create policy "Learners insert own explanations"
  on public.course_match_explanations for insert
  to authenticated
  with check (user_id = auth.uid());

-- ------------------------------------------------------------
-- 5. Verification history: let admins record a publish/re-check
--    (the table had a read policy only, so inserts were refused)
-- ------------------------------------------------------------
drop policy if exists "Admins can insert verification history" on public.course_verification_history;
create policy "Admins can insert verification history"
  on public.course_verification_history for insert
  to authenticated
  with check (
    verified_by = auth.uid()
    and exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'system_admin'))
  );

-- ------------------------------------------------------------
-- 6. match_courses() – rules only, no AI
--
--   APS: best 6 subjects excluding Life Orientation, plus half LO capped at 2
--        (the same "Best 6 + half Life Orientation" convention as src/lib/aps.js).
--   Subject match: exact name, or the requirement as a prefix ("English" matches
--        "English Home Language"), or an alternative the admin listed explicitly.
--        "Mathematical Literacy" never matches "Mathematics" by name.
--   qualifies:    APS >= minimum and every compulsory subject >= its minimum
--   close:        not qualifying, APS at most 3 short, no compulsory subject missing,
--                 and at most one compulsory subject at most 10 points short
--   not_eligible: anything else
--   score (0–100, qualifies/close only): weights from app_settings.match_weights
--
-- security invoker: RLS still applies, so learners only ever see their own
-- marks and active, verified courses. Inactive/unverified courses are also
-- filtered out explicitly, so admins get the same answer as learners.
-- ------------------------------------------------------------
create or replace function public.match_courses(course_ids uuid[] default null)
returns table (
  course_id         uuid,
  course_name       text,
  institution_name  text,
  qualification_type text,
  province          text,
  study_mode        text,
  field_tags        text[],
  summary_plain     text,
  course_updated_at timestamptz,
  status            text,
  score             int,
  aps               int,
  aps_required      int,
  subjects_met      jsonb,
  subjects_short    jsonb
)
language sql
stable
security invoker
set search_path = public
as $$
  with me as (
    select
      lower(concat_ws(' ', p.career_interests, p.career_goals, p.study_fields)) as interest_text,
      case
        when cardinality(coalesce(p.preferred_provinces, '{}')) > 0 then p.preferred_provinces
        when p.province is not null and p.province <> '' then array[p.province]
        else '{}'::text[]
      end as provinces,
      coalesce(p.preferred_qualifications, '{}') as quals,
      coalesce(p.preferred_study_modes, '{}') as modes
    from public.profiles p
    where p.id = auth.uid()
  ),
  interest_words as (
    select distinct w
    from me, regexp_split_to_table(coalesce(me.interest_text, ''), '[^a-z]+') as w
    where length(w) >= 4
  ),
  marks as (
    select s.subject, max(s.mark) as mark
    from public.student_subjects s
    where s.user_id = auth.uid() and s.mark is not null
    group by s.subject
  ),
  points as (
    select m.subject,
      case
        when m.mark >= 80 then 7 when m.mark >= 70 then 6 when m.mark >= 60 then 5
        when m.mark >= 50 then 4 when m.mark >= 40 then 3 when m.mark >= 30 then 2
        else 1
      end as pts
    from marks m
  ),
  learner_aps as (
    select
      coalesce((select sum(b.pts) from (
        select pts from points where subject <> 'Life Orientation' order by pts desc limit 6
      ) b), 0)::int
      + coalesce((select least(2, max(pts) / 2) from points where subject = 'Life Orientation'), 0)::int
      as aps
  ),
  weights as (
    select coalesce((select value from public.app_settings where key = 'match_weights'), '{}'::jsonb) as w
  ),
  candidates as (
    select c.*, i.institution_name, cp.province as campus_province
    from public.courses c
    join public.institutions i on i.id = c.institution_id
    left join public.campuses cp on cp.id = c.campus_id
    where c.is_active = true
      and c.verification_status = 'verified'
      and (match_courses.course_ids is null or c.id = any(match_courses.course_ids))
  ),
  req_eval as (
    select
      r.course_id,
      r.subject_name,
      r.minimum_percentage,
      coalesce(r.is_compulsory, true) as compulsory,
      (
        select max(m.mark)
        from marks m
        where lower(m.subject) = lower(trim(r.subject_name))
           or starts_with(lower(m.subject), lower(trim(r.subject_name)) || ' ')
           or exists (
             select 1
             from regexp_split_to_table(coalesce(r.accepted_alternatives, ''), '\s*[,;/]\s*') as alt
             where length(trim(alt)) > 0
               and (lower(m.subject) = lower(trim(alt))
                    or starts_with(lower(m.subject), lower(trim(alt)) || ' '))
           )
      ) as mark
    from public.course_requirements r
    join candidates c on c.id = r.course_id
  ),
  req_summary as (
    select
      e.course_id,
      coalesce(jsonb_agg(
        jsonb_build_object('subject', e.subject_name, 'mark', e.mark, 'minimum', e.minimum_percentage)
        order by e.subject_name
      ) filter (where e.mark is not null and e.mark >= coalesce(e.minimum_percentage, 0)), '[]'::jsonb) as met,
      coalesce(jsonb_agg(
        jsonb_build_object('subject', e.subject_name, 'mark', e.mark, 'minimum', e.minimum_percentage)
        order by e.subject_name
      ) filter (where e.compulsory and (e.mark is null or e.mark < coalesce(e.minimum_percentage, 0))), '[]'::jsonb) as short_list,
      count(*) filter (where e.compulsory and e.mark is null) as missing_count,
      count(*) filter (where e.compulsory and e.mark is not null and e.mark < coalesce(e.minimum_percentage, 0)) as short_count,
      coalesce(max(e.minimum_percentage - e.mark) filter (
        where e.compulsory and e.mark is not null and e.mark < e.minimum_percentage
      ), 0) as max_gap
    from req_eval e
    group by e.course_id
  ),
  evaluated as (
    select
      c.*,
      la.aps as learner_aps,
      coalesce(rs.met, '[]'::jsonb) as met,
      coalesce(rs.short_list, '[]'::jsonb) as short_list,
      case
        when (c.minimum_aps is null or la.aps >= c.minimum_aps)
             and coalesce(rs.missing_count, 0) = 0
             and coalesce(rs.short_count, 0) = 0
          then 'qualifies'
        when coalesce(rs.missing_count, 0) = 0
             and coalesce(rs.short_count, 0) <= 1
             and coalesce(rs.max_gap, 0) <= 10
             and (c.minimum_aps is null or c.minimum_aps - la.aps <= 3)
          then 'close'
        else 'not_eligible'
      end as match_status
    from candidates c
    cross join learner_aps la
    left join req_summary rs on rs.course_id = c.id
  ),
  scored as (
    select
      e.*,
      case when e.match_status = 'not_eligible' then null else round(
          coalesce((wt.w ->> 'interest')::numeric, 40) * (
            case when cardinality(e.field_tags) = 0 then 0 else (
              select count(*)::numeric
              from unnest(e.field_tags) as t
              where length(trim(t)) > 0
                and (position(lower(trim(t)) in coalesce(me.interest_text, '')) > 0
                     or exists (select 1 from interest_words iw where position(iw.w in lower(t)) > 0))
            ) / cardinality(e.field_tags) end
          )
        + coalesce((wt.w ->> 'aps_margin')::numeric, 25) * (
            case when e.match_status = 'qualifies' and e.minimum_aps is not null
              then least(greatest(e.learner_aps - e.minimum_aps, 0), 6) / 6.0 else 0 end
          )
        + coalesce((wt.w ->> 'province')::numeric, 15) * (
            case when coalesce(e.province, e.campus_province) = any(coalesce(me.provinces, '{}'))
                   or e.campus_province = any(coalesce(me.provinces, '{}'))
              then 1 else 0 end
          )
        + coalesce((wt.w ->> 'qualification')::numeric, 10) * (
            case when e.qualification_type = any(coalesce(me.quals, '{}')) then 1 else 0 end
          )
        + coalesce((wt.w ->> 'study_mode')::numeric, 10) * (
            case when e.study_mode = any(coalesce(me.modes, '{}')) then 1 else 0 end
          )
      )::int end as match_score
    from evaluated e
    cross join weights wt
    left join me on true
  )
  select
    s.id,
    s.course_name,
    s.institution_name,
    s.qualification_type,
    coalesce(s.province, s.campus_province),
    s.study_mode,
    s.field_tags,
    s.summary_plain,
    s.updated_at,
    s.match_status,
    case when s.match_score is null then null else least(100, greatest(0, s.match_score)) end,
    s.learner_aps,
    s.minimum_aps,
    s.met,
    s.short_list
  from scored s
  order by
    case s.match_status when 'qualifies' then 0 when 'close' then 1 else 2 end,
    s.match_score desc nulls last,
    s.course_name;
$$;

comment on function public.match_courses(uuid[]) is
  'Rules-based course matching for the signed-in learner. Returns facts (status, score, APS, subjects met/short) – no AI.';

revoke all on function public.match_courses(uuid[]) from public, anon;
grant execute on function public.match_courses(uuid[]) to authenticated;

-- ------------------------------------------------------------
-- 7. consume_ai_quota() – adds 1 to today's count if under both caps
--    current_date follows the database time zone (UTC on Supabase), so the
--    daily reset happens at 02:00 South African time.
-- ------------------------------------------------------------
create or replace function public.consume_ai_quota(p_action text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_limits jsonb := (select value from public.app_settings where key = 'ai_limits');
  v_user_cap int := coalesce((v_limits -> 'user_daily' ->> p_action)::int, 5);
  v_global_cap int := coalesce((v_limits -> 'global_daily' ->> p_action)::int, 200);
  v_enabled boolean := coalesce((v_limits -> 'enabled' ->> p_action)::boolean, true);
begin
  if v_user is null or not v_enabled or v_user_cap <= 0 then
    return false;
  end if;

  if (select coalesce(sum(count), 0) from public.ai_quota_usage
      where day = current_date and action = p_action) >= v_global_cap then
    return false;
  end if;

  insert into public.ai_quota_usage (user_id, day, action, count)
  values (v_user, current_date, p_action, 1)
  on conflict (user_id, day, action) do update
    set count = ai_quota_usage.count + 1
    where ai_quota_usage.count < v_user_cap;

  return found;
end;
$$;

revoke all on function public.consume_ai_quota(text) from public, anon;
grant execute on function public.consume_ai_quota(text) to authenticated;

-- ------------------------------------------------------------
-- 8. ai_usage_today() – admin-only summary for the AI status card
-- ------------------------------------------------------------
create or replace function public.ai_usage_today()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_limits jsonb := coalesce((select value from public.app_settings where key = 'ai_limits'), '{}'::jsonb);
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'system_admin')) then
    return null;
  end if;

  return jsonb_build_object(
    'day', current_date,
    'used', coalesce((
      select jsonb_object_agg(action, total)
      from (select action, sum(count) as total from public.ai_quota_usage
            where day = current_date group by action) u
    ), '{}'::jsonb),
    'learners', coalesce((
      select count(distinct user_id) from public.ai_quota_usage where day = current_date
    ), 0),
    'limits', v_limits
  );
end;
$$;

revoke all on function public.ai_usage_today() from public, anon;
grant execute on function public.ai_usage_today() to authenticated;
