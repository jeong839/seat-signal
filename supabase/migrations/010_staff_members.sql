-- 보안 점검 반영: 직원 인증을 마친 사람만 데이터를 보고, 의자 누르기도 PIN이 필요하다. 구글 로그인 대비.
create table if not exists public.staff_members (user_id uuid primary key references auth.users(id) on delete cascade, joined_at timestamptz not null default now());
alter table public.staff_members enable row level security;
revoke all on public.staff_members from public, anon, authenticated;
insert into public.staff_members (user_id) select id from auth.users on conflict do nothing;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff_members where user_id = auth.uid())
$$;
grant execute on function public.is_staff() to authenticated;
revoke execute on function public.is_staff() from anon, public;

-- 이메일 가입은 코드 확인 직후 자동으로 직원이 된다 (구글 가입은 가입 뒤 코드를 따로 입력)
create or replace function public.add_email_member() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(new.raw_app_meta_data ->> 'provider', 'email') = 'email' then
    insert into public.staff_members (user_id) values (new.id) on conflict do nothing;
  end if;
  return new;
end $$;
revoke all on function public.add_email_member() from public, anon, authenticated;
drop trigger if exists add_email_member on auth.users;
create trigger add_email_member after insert on auth.users for each row execute function public.add_email_member();

create or replace function public.check_signup_code() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
declare h text; given text;
begin
  if coalesce(new.raw_app_meta_data ->> 'provider', 'email') <> 'email' then return new; end if;
  select signup_code_hash into h from public.staff_secret where id = 1;
  given := coalesce(new.raw_user_meta_data ->> 'staff_code', '');
  if h is null or given = '' or h <> extensions.crypt(given, h) then
    raise exception 'bad staff code';
  end if;
  new.raw_user_meta_data := new.raw_user_meta_data - 'staff_code';
  return new;
end $$;

-- 구글로 로그인한 사람이 직원 코드를 넣어 직원이 된다 (5번 틀리면 30초 잠금)
create or replace function public.join_staff(p_code text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare s public.staff_secret;
begin
  if auth.uid() is null then return 'no_login'; end if;
  select * into s from public.staff_secret where id = 1 for update;
  if s.locked_until is not null and s.locked_until > now() then return 'locked'; end if;
  if p_code is null or s.signup_code_hash is null or s.signup_code_hash <> extensions.crypt(p_code, s.signup_code_hash) then
    update public.staff_secret set
      fail_count = case when fail_count + 1 >= 5 then 0 else fail_count + 1 end,
      locked_until = case when fail_count + 1 >= 5 then now() + interval '30 seconds' else null end
    where id = 1;
    return 'bad_code';
  end if;
  insert into public.staff_members (user_id) values (auth.uid()) on conflict do nothing;
  return 'ok';
end $$;
grant execute on function public.join_staff(text) to authenticated;
revoke execute on function public.join_staff(text) from anon, public;

-- 내 계정 삭제 (개인정보 삭제 수단)
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  delete from auth.users where id = auth.uid();
end $$;
grant execute on function public.delete_my_account() to authenticated;
revoke execute on function public.delete_my_account() from anon, public;

-- PIN·슈퍼 코드·PIN 재설정은 직원만
create or replace function public.pin_status(p_pin text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare s public.staff_secret;
begin
  if not public.is_staff() then return 'not_staff'; end if;
  select * into s from public.staff_secret where id = 1 for update;
  if s.locked_until is not null and s.locked_until > now() then return 'locked'; end if;
  if p_pin is not null and s.pin_hash = extensions.crypt(p_pin, s.pin_hash) then
    update public.staff_secret set fail_count = 0, locked_until = null where id = 1;
    return 'ok';
  end if;
  update public.staff_secret set
    fail_count = case when fail_count + 1 >= 5 then 0 else fail_count + 1 end,
    locked_until = case when fail_count + 1 >= 5 then now() + interval '30 seconds' else null end
  where id = 1;
  return 'bad_pin';
end $$;

create or replace function public.super_status(p_code text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare s public.staff_secret;
begin
  if not public.is_staff() then return 'not_staff'; end if;
  select * into s from public.staff_secret where id = 1 for update;
  if s.super_locked_until is not null and s.super_locked_until > now() then return 'locked'; end if;
  if p_code is not null and s.super_hash is not null and s.super_hash = extensions.crypt(p_code, s.super_hash) then
    update public.staff_secret set super_fail = 0, super_locked_until = null where id = 1;
    return 'ok';
  end if;
  update public.staff_secret set
    super_fail = case when super_fail + 1 >= 5 then 0 else super_fail + 1 end,
    super_locked_until = case when super_fail + 1 >= 5 then now() + interval '60 seconds' else null end
  where id = 1;
  return 'bad_code';
end $$;

create or replace function public.reset_pin(p_code text, p_new text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare s public.staff_secret;
begin
  if not public.is_staff() then return 'not_staff'; end if;
  select * into s from public.staff_secret where id = 1 for update;
  if s.locked_until is not null and s.locked_until > now() then return 'locked'; end if;
  if p_code is null or s.signup_code_hash is null or s.signup_code_hash <> extensions.crypt(p_code, s.signup_code_hash) then
    update public.staff_secret set
      fail_count = case when fail_count + 1 >= 5 then 0 else fail_count + 1 end,
      locked_until = case when fail_count + 1 >= 5 then now() + interval '30 seconds' else null end
    where id = 1;
    return 'bad_code';
  end if;
  if p_new is null or p_new !~ '^[0-9]{4,8}$' then return 'invalid'; end if;
  update public.staff_secret set pin_hash = extensions.crypt(p_new, extensions.gen_salt('bf')), fail_count = 0, locked_until = null where id = 1;
  return 'ok';
end $$;

-- 의자 누르기(센서 흉내)도 PIN이 필요하다
drop function if exists public.tap_chair(integer);
create or replace function public.tap_chair(p_id integer, p_pin text) returns text
language plpgsql security definer set search_path = public as $$
declare st text; cur text; nxt text; why text;
begin
  st := public.pin_status(p_pin);
  if st <> 'ok' then return st; end if;
  perform public.expire_chairs();
  select status into cur from public.chairs where id = p_id for update;
  if cur is null then return 'unknown'; end if;
  if cur = 'red' then nxt := 'yellow'; why := '이석';
  elsif cur = 'yellow' then nxt := 'red'; why := '복귀';
  else nxt := 'red'; why := '착석'; end if;
  update public.chairs set status = nxt, away_started_at = case when nxt = 'yellow' then now() else null end, updated_at = now() where id = p_id;
  insert into public.chair_events (chair_id, from_status, to_status, reason) values (p_id, cur, nxt, why);
  return 'ok';
end $$;
revoke all on function public.tap_chair(integer, text) from public, anon;
grant execute on function public.tap_chair(integer, text) to authenticated;
revoke execute on function public.rls_auto_enable() from authenticated, anon, public;

-- 읽기도 직원만
drop policy if exists logs_read on public.staff_logs;
drop policy if exists events_read on public.chair_events;
drop policy if exists chairs_read on public.chairs;
drop policy if exists settings_read on public.app_settings;
create policy logs_read on public.staff_logs for select to authenticated using (public.is_staff());
create policy events_read on public.chair_events for select to authenticated using (public.is_staff());
create policy chairs_read on public.chairs for select to authenticated using (public.is_staff());
create policy settings_read on public.app_settings for select to authenticated using (public.is_staff());
