-- Table privileges for the Supabase API roles.
--
-- Newer Supabase projects do not grant the anon and authenticated roles access
-- to tables created in the public schema, so the app failed with
-- "permission denied for table profiles". Every table here has row level
-- security enabled: these grants let the API reach the tables, and the RLS
-- policies still decide which rows each user can read or change.

-- Signed-out visitors only read (public catalogue, funding, resources).
grant usage on schema public to anon, authenticated, service_role;
grant select on all tables in schema public to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;

-- AI quota counters are only changed through consume_ai_quota() (security definer).
revoke all on public.ai_quota_usage from anon, authenticated;

-- Tables created by later migrations get the same privileges.
alter default privileges in schema public grant select on tables to anon;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to anon, authenticated, service_role;
