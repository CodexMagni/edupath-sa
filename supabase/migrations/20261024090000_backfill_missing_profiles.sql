insert into public.profiles (id, full_name)
select
  users.id,
  coalesce(
    nullif(trim(users.raw_user_meta_data->>'full_name'), ''),
    nullif(split_part(coalesce(users.email, ''), '@', 1), '')
  )
from auth.users as users
left join public.profiles as profiles on profiles.id = users.id
where profiles.id is null
on conflict (id) do nothing;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data->>'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;
