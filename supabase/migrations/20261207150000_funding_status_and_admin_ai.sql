-- ============================================================
-- EduPath SA – Funding status from dates, admin-only grounded AI
--
-- Adds:
--   * funding_opportunities.last_checked_at   – when the record was last checked
--   * funding_opportunities.last_check_result – the admin "Check now" result
--     (status, closing_date, note, sources) from the grounded funding-status action
--   * application_status(funding_opportunities) – open / closing_soon / closed /
--     not_open_yet / unknown, worked out from opening_date and closing_date.
--     PostgREST computed field: select('*, application_status').
--   * ai_limits: adds "pathway-research" (admin-only grounded research) and
--     removes the retired "course-match" action. Existing values are kept.
--
-- Non-destructive: only adds columns and a function and edits one settings row.
-- Back up first (npm run db:backup), preview (npm run db:preview), then npm run db:push.
-- ============================================================

alter table public.funding_opportunities add column if not exists last_checked_at timestamptz;
alter table public.funding_opportunities add column if not exists last_check_result jsonb;

comment on column public.funding_opportunities.last_checked_at is 'When an admin last checked this record (manual verify or the grounded "Check now")';
comment on column public.funding_opportunities.last_check_result is 'Result of the last admin "Check now": status, closing_date, note, sources. Advisory: admins apply date changes themselves.';

-- Existing verified records count as checked on their verification date.
update public.funding_opportunities
set last_checked_at = last_verified::timestamptz
where last_checked_at is null and last_verified is not null;

-- ------------------------------------------------------------
-- application_status() – no AI, dates only
--   closed:       closing_date before today
--   not_open_yet: opening_date after today
--   closing_soon: closes within the next 14 days (today included)
--   open:         has a closing date in the future, or opened with no closing date
--   unknown:      no dates
-- "today" is South African time, so the status flips at local midnight.
-- ------------------------------------------------------------
create or replace function public.application_status(f public.funding_opportunities)
returns text
language sql
stable
set search_path = public
as $$
  select case
    when f.closing_date is not null
         and f.closing_date < (now() at time zone 'Africa/Johannesburg')::date then 'closed'
    when f.opening_date is not null
         and f.opening_date > (now() at time zone 'Africa/Johannesburg')::date then 'not_open_yet'
    when f.closing_date is not null
         and f.closing_date <= (now() at time zone 'Africa/Johannesburg')::date + 14 then 'closing_soon'
    when f.closing_date is not null or f.opening_date is not null then 'open'
    else 'unknown'
  end;
$$;

comment on function public.application_status(public.funding_opportunities) is
  'Funding application status from opening/closing dates (Africa/Johannesburg). No AI.';

grant execute on function public.application_status(public.funding_opportunities) to anon, authenticated;

-- ------------------------------------------------------------
-- AI limits: add pathway-research, drop course-match
-- ------------------------------------------------------------
update public.app_settings
set value = jsonb_set(
      jsonb_set(
        jsonb_set(
          value #- '{user_daily,course-match}' #- '{global_daily,course-match}' #- '{enabled,course-match}',
          '{user_daily,pathway-research}', coalesce(value #> '{user_daily,pathway-research}', '5'::jsonb), true),
        '{global_daily,pathway-research}', coalesce(value #> '{global_daily,pathway-research}', '20'::jsonb), true),
      '{enabled,pathway-research}', coalesce(value #> '{enabled,pathway-research}', 'true'::jsonb), true),
    updated_at = now()
where key = 'ai_limits';
