-- FactoryIQ secure public signup.
-- Public registrations receive Employee role; admin role remains server-managed.

create or replace function private.factoryiq_default_auth_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.raw_app_meta_data := jsonb_set(
    coalesce(new.raw_app_meta_data, '{}'::jsonb),
    '{role}',
    to_jsonb(
      case
        when coalesce(new.raw_app_meta_data ->> 'role', '') in ('admin', 'employee')
          then new.raw_app_meta_data ->> 'role'
        else 'employee'
      end
    ),
    true
  );
  return new;
end;
$$;

revoke all on function private.factoryiq_default_auth_role() from public, anon, authenticated;

drop trigger if exists factoryiq_default_auth_role on auth.users;
create trigger factoryiq_default_auth_role
before insert on auth.users
for each row execute function private.factoryiq_default_auth_role();

update auth.users
set raw_app_meta_data = jsonb_set(
  coalesce(raw_app_meta_data, '{}'::jsonb),
  '{role}',
  '"employee"'::jsonb,
  true
)
where coalesce(raw_app_meta_data ->> 'role', '') not in ('admin', 'employee');
