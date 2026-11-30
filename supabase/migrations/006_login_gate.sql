-- 사이트 전체를 로그인 뒤로 옮긴다. 가입은 직원 코드가 맞아야만 된다.
alter table public.staff_secret add column if not exists signup_code_hash text;
update public.staff_secret set signup_code_hash = extensions.crypt('__SIGNUP_CODE__', extensions.gen_salt('bf')) where id = 1 and signup_code_hash is null;

create or replace function public.check_signup_code() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
declare h text; given text;
begin
  select signup_code_hash into h from public.staff_secret where id = 1;
  given := coalesce(new.raw_user_meta_data ->> 'staff_code', '');
  if h is null or given = '' or h <> extensions.crypt(given, h) then
    raise exception 'bad staff code';
  end if;
  new.raw_user_meta_data := new.raw_user_meta_data - 'staff_code';
  return new;
end $$;
revoke all on function public.check_signup_code() from public, anon, authenticated;
grant execute on function public.check_signup_code() to supabase_auth_admin;
drop trigger if exists check_signup_code on auth.users;
create trigger check_signup_code before insert on auth.users for each row execute function public.check_signup_code();

create or replace function public.change_signup_code(p_pin text, p_new text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare st text;
begin
  st := public.pin_status(p_pin);
  if st <> 'ok' then return st; end if;
  if p_new is null or length(p_new) < 6 then return 'invalid'; end if;
  update public.staff_secret set signup_code_hash = extensions.crypt(p_new, extensions.gen_salt('bf')) where id = 1;
  return 'ok';
end $$;

-- 읽기와 실행은 로그인한 사람만
drop policy if exists logs_read on public.staff_logs;
drop policy if exists events_read on public.chair_events;
drop policy if exists chairs_read on public.chairs;
drop policy if exists settings_read on public.app_settings;
create policy logs_read on public.staff_logs for select to authenticated using (true);
create policy events_read on public.chair_events for select to authenticated using (true);
create policy chairs_read on public.chairs for select to authenticated using (true);
create policy settings_read on public.app_settings for select to authenticated using (true);

revoke execute on all functions in schema public from anon, public;
revoke all on function public.change_signup_code(text, text) from public, anon;
grant execute on function
  public.verify_pin(text), public.change_pin(text, text), public.change_signup_code(text, text),
  public.set_away_minutes(integer, text), public.set_demo_mode(boolean, text), public.set_require_confirm(boolean, text),
  public.add_chair(text), public.remove_chair(text), public.reset_demo(text), public.handle_log(bigint, text),
  public.handle_all_logs(text), public.expire_chairs(), public.tap_chair(integer), public.server_now()
to authenticated;
