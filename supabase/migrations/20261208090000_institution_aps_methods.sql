-- ============================================================
-- Institution-specific APS methods
--
-- Universities publish course minimums on their own APS scales. Wits, for example,
-- scores up to 8 points a subject with +2 for English and Mathematics (maximum 56),
-- so a Wits minimum cannot be compared with the standard "best 6 + half LO" score.
--
--   institutions.aps_method  'standard' (default: best 6 + half LO), 'nsc_best6'
--                            (best 6 on the NSC 7-point scale, LO excluded) or 'wits'
--   courses.minimum_aps      stored on the institution's own scale (now 0-60)
--   match_courses()          computes the learner's APS on each course's scale
--
-- Add a method here (and in match_courses) before importing another institution
-- whose prospectus uses its own scale.
-- ============================================================

alter table public.institutions
  add column if not exists aps_method text not null default 'standard';

do $$ begin
  alter table public.institutions
    add constraint institutions_aps_method_check check (aps_method in ('standard', 'nsc_best6', 'wits'));
exception when duplicate_object then null;
end $$;

comment on column public.institutions.aps_method is
  'How this institution calculates APS: standard (best 6 + half LO), nsc_best6 (best 6, LO excluded) or wits (Wits 8-point scale, max 56).';

update public.institutions
set aps_method = 'wits'
where institution_name = 'University of the Witwatersrand';

-- Universities whose published minimums use the NSC 7-point scale over the best six
-- subjects with Life Orientation excluded (as stated in their admission documents).
update public.institutions
set aps_method = 'nsc_best6'
where institution_name in (
  'University of Johannesburg', 'University of Pretoria', 'Tshwane University of Technology',
  'Vaal University of Technology', 'Mangosuthu University of Technology', 'University of Zululand',
  'University of Limpopo', 'University of Venda'
);

alter table public.courses drop constraint if exists courses_minimum_aps_check;
alter table public.courses
  add constraint courses_minimum_aps_check check (minimum_aps >= 0 and minimum_aps <= 60);
comment on column public.courses.minimum_aps is
  'Minimum APS on the institution''s own scale (see institutions.aps_method); null if not published';

-- match_courses() gains the institution's APS method. Same signature and output.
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
  -- Wits scale (wits.ac.za/undergraduate/entry-requirements): 90-100 = 8 ... 40-49 = 3,
  -- below 40 = 0; English and Mathematics get +2 from 60%; Life Orientation has its own
  -- scale (90+ = 4, 80-89 = 3, 70-79 = 2, 60-69 = 1). Best seven including LO.
  wits_points as (
    select m.subject,
      case
        when m.subject = 'Life Orientation' then
          case when m.mark >= 90 then 4 when m.mark >= 80 then 3 when m.mark >= 70 then 2
               when m.mark >= 60 then 1 else 0 end
        else
          (case when m.mark >= 90 then 8 when m.mark >= 80 then 7 when m.mark >= 70 then 6
                when m.mark >= 60 then 5 when m.mark >= 50 then 4 when m.mark >= 40 then 3
                else 0 end)
          + case when m.mark >= 60
                  and (m.subject = 'Mathematics' or m.subject like 'English %' or m.subject = 'English')
                 then 2 else 0 end
      end as pts
    from marks m
  ),
  learner_aps as (
    select
      -- standard: best 6 excluding LO, plus half LO capped at 2 (src/lib/aps.js)
      (coalesce((select sum(b.pts) from (
        select pts from points where subject <> 'Life Orientation' order by pts desc limit 6
      ) b), 0)
      + coalesce((select least(2, max(pts) / 2) from points where subject = 'Life Orientation'), 0))::int
      as aps,
      (coalesce((select sum(b.pts) from (
        select pts from wits_points where subject <> 'Life Orientation' order by pts desc limit 6
      ) b), 0)
      + coalesce((select max(pts) from wits_points where subject = 'Life Orientation'), 0))::int
      as aps_wits,
      coalesce((select sum(b.pts) from (
        select pts from points where subject <> 'Life Orientation' order by pts desc limit 6
      ) b), 0)::int
      as aps_best6
  ),
  weights as (
    select coalesce((select value from public.app_settings where key = 'match_weights'), '{}'::jsonb) as w
  ),
  candidates as (
    select c.*, i.institution_name, i.aps_method, cp.province as campus_province
    from public.courses c
    join public.institutions i on i.id = c.institution_id
    left join public.campuses cp on cp.id = c.campus_id
    where c.is_active = true
      and c.verification_status = 'verified'
      and (match_courses.course_ids is null or c.id = any(match_courses.course_ids))
  ),
  -- One row per requirement: the learner's best option among the required subject and
  -- its accepted alternatives. An alternative may carry its own minimum, written as
  -- "Mathematical Literacy: 70"; without one it takes the requirement's minimum.
  req_eval as (
    select
      r.course_id,
      coalesce(best.subject, r.subject_name) as subject_name,
      coalesce(best.minimum, r.minimum_percentage) as minimum_percentage,
      coalesce(r.is_compulsory, true) as compulsory,
      best.mark
    from public.course_requirements r
    join candidates c on c.id = r.course_id
    left join lateral (
      select o.subject, o.minimum, m.mark
      from (
        select trim(r.subject_name) as subject, r.minimum_percentage as minimum
        union all
        select
          trim(split_part(alt, ':', 1)),
          coalesce(nullif(regexp_replace(split_part(alt, ':', 2), '[^0-9]', '', 'g'), '')::numeric,
                   r.minimum_percentage)
        from regexp_split_to_table(coalesce(r.accepted_alternatives, ''), '\s*[,;/]\s*') as alt
        where length(trim(alt)) > 0
      ) o
      join marks m
        on lower(m.subject) = lower(o.subject)
        or starts_with(lower(m.subject), lower(o.subject) || ' ')
      order by m.mark - coalesce(o.minimum, 0) desc
      limit 1
    ) best on true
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
      (case c.aps_method when 'wits' then la.aps_wits when 'nsc_best6' then la.aps_best6 else la.aps end) as learner_aps,
      coalesce(rs.met, '[]'::jsonb) as met,
      coalesce(rs.short_list, '[]'::jsonb) as short_list,
      case
        when (c.minimum_aps is null or (case c.aps_method when 'wits' then la.aps_wits when 'nsc_best6' then la.aps_best6 else la.aps end) >= c.minimum_aps)
             and coalesce(rs.missing_count, 0) = 0
             and coalesce(rs.short_count, 0) = 0
          then 'qualifies'
        when coalesce(rs.missing_count, 0) = 0
             and coalesce(rs.short_count, 0) <= 1
             and coalesce(rs.max_gap, 0) <= 10
             and (c.minimum_aps is null or c.minimum_aps - (case c.aps_method when 'wits' then la.aps_wits when 'nsc_best6' then la.aps_best6 else la.aps end) <= 3)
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
