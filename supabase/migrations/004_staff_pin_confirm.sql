-- 직원 PIN, 직원 확인 단계(정리 대기), 전체 처리 완료
create extension if not exists pgcrypto with schema extensions;

alter table public.chairs drop constraint if exists chairs_status_check;
alter table public.chairs add constraint chairs_status_check check (status in ('green', 'red', 'yellow', 'hold'));
alter table public.app_settings add column if not exists require_confirm boolean not null default true;

create table if not exists public.staff_secret (
  id integer primary key default 1 check (id = 1),
  pin_hash text not null,
  fail_count integer not null default 0,
  locked_until timestamptz
);
alter table public.staff_secret enable row level security;
revoke all on public.staff_secret from public, anon, authenticated;
insert into public.staff_secret (id, pin_hash)
values (1, extensions.crypt('1234', extensions.gen_salt('bf'))) on conflict (id) do nothing;

-- PIN 확인: 5번 틀리면 30초 동안 막는다
create or replace function public.pin_status(p_pin text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare s public.staff_secret;
begin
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
revoke all on function public.pin_status(text) from public, anon, authenticated;

-- 예전 (PIN 없는) 함수는 없앤다
drop function if exists public.add_chair();
drop function if exists public.remove_chair();
drop function if exists public.reset_demo();
drop function if exists public.set_demo_mode(boolean);
drop function if exists public.set_away_minutes(integer);
drop function if exists public.handle_log(bigint);

create or replace function public.verify_pin(p_pin text) returns text
language sql security definer set search_path = public as $$ select public.pin_status(p_pin) $$;

create or replace function public.change_pin(p_old text, p_new text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare st text;
begin
  st := public.pin_status(p_old);
  if st <> 'ok' then return st; end if;
  if p_new is null or p_new !~ '^[0-9]{4,8}$' then return 'invalid'; end if;
  update public.staff_secret set pin_hash = extensions.crypt(p_new, extensions.gen_salt('bf')) where id = 1;
  return 'ok';
end $$;

create or replace function public.set_away_minutes(p_min integer, p_pin text) returns text
language plpgsql security definer set search_path = public as $$
declare st text;
begin
  st := public.pin_status(p_pin);
  if st <> 'ok' then return st; end if;
  update public.app_settings set away_minutes = greatest(1, least(180, p_min)), updated_at = now() where id = 1;
  return 'ok';
end $$;

create or replace function public.set_demo_mode(p_on boolean, p_pin text) returns text
language plpgsql security definer set search_path = public as $$
declare st text;
begin
  st := public.pin_status(p_pin);
  if st <> 'ok' then return st; end if;
  update public.app_settings set demo_mode = p_on, updated_at = now() where id = 1;
  return 'ok';
end $$;

create or replace function public.set_require_confirm(p_on boolean, p_pin text) returns text
language plpgsql security definer set search_path = public as $$
declare st text;
begin
  st := public.pin_status(p_pin);
  if st <> 'ok' then return st; end if;
  update public.app_settings set require_confirm = p_on, updated_at = now() where id = 1;
  return 'ok';
end $$;

create or replace function public.add_chair(p_pin text) returns text
language plpgsql security definer set search_path = public as $$
declare st text; nid integer;
begin
  st := public.pin_status(p_pin);
  if st <> 'ok' then return st; end if;
  lock table public.chairs in share row exclusive mode;
  select coalesce(max(id), 0) + 1 into nid from public.chairs;
  if nid > 200 then return 'too_many'; end if;
  insert into public.chairs (id, table_number) values (nid, ((nid - 1) / 4) + 1);
  return 'ok';
end $$;

create or replace function public.remove_chair(p_pin text) returns text
language plpgsql security definer set search_path = public as $$
declare st text; lid integer; cs text;
begin
  st := public.pin_status(p_pin);
  if st <> 'ok' then return st; end if;
  lock table public.chairs in share row exclusive mode;
  if (select count(*) from public.chairs) <= 1 then return 'last'; end if;
  select id, status into lid, cs from public.chairs order by id desc limit 1;
  if cs <> 'green' then return 'in_use'; end if;
  delete from public.chairs where id = lid;
  return 'ok';
end $$;

create or replace function public.reset_demo(p_pin text) returns text
language plpgsql security definer set search_path = public as $$
declare st text;
begin
  st := public.pin_status(p_pin);
  if st <> 'ok' then return st; end if;
  update public.chairs set status = 'green', away_started_at = null, updated_at = now() where true;
  delete from public.staff_logs where true;
  delete from public.chair_events where true;
  return 'ok';
end $$;

-- 알림 한 개를 처리하면 그 의자가 정리 대기였을 때 빈자리(초록)가 된다
create or replace function public.handle_log(p_id bigint, p_pin text) returns text
language plpgsql security definer set search_path = public as $$
declare st text; cid integer;
begin
  st := public.pin_status(p_pin);
  if st <> 'ok' then return st; end if;
  update public.staff_logs set handled_at = now() where id = p_id and handled_at is null returning chair_id into cid;
  if cid is not null then
    update public.chairs set status = 'green', updated_at = now() where id = cid and status = 'hold';
    if found then
      insert into public.chair_events (chair_id, from_status, to_status, reason) values (cid, 'hold', 'green', '직원 확인');
    end if;
  end if;
  return 'ok';
end $$;

create or replace function public.handle_all_logs(p_pin text) returns text
language plpgsql security definer set search_path = public as $$
declare st text;
begin
  st := public.pin_status(p_pin);
  if st <> 'ok' then return st; end if;
  update public.staff_logs set handled_at = now() where handled_at is null;
  with h as (
    update public.chairs set status = 'green', updated_at = now() where status = 'hold' returning id
  )
  insert into public.chair_events (chair_id, from_status, to_status, reason)
  select id, 'hold', 'green', '직원 확인' from h;
  return 'ok';
end $$;

-- 시간이 지난 노란불: 직원 확인이 켜져 있으면 정리 대기, 꺼져 있으면 바로 초록
create or replace function public.expire_chairs() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer; mins integer; req boolean; nxt text;
begin
  select away_minutes, require_confirm into mins, req from public.app_settings where id = 1;
  nxt := case when req then 'hold' else 'green' end;
  with expired as (
    update public.chairs
       set status = nxt, away_started_at = null, updated_at = now()
     where status = 'yellow' and now() - away_started_at >= public.away_limit()
    returning id
  ), l as (
    insert into public.staff_logs (chair_id, message)
    select id, '[' || id || '번 의자] ' || mins || '분 초과 - 소지품 보관 바구니 이동 필요' from expired
  ), e as (
    insert into public.chair_events (chair_id, from_status, to_status, reason)
    select id, 'yellow', nxt, '시간 초과' from expired
  )
  select count(*) into n from expired;
  return n;
end $$;

-- 정리 대기 의자에 다시 앉으면 빨강(착석)
create or replace function public.tap_chair(p_id integer) returns void
language plpgsql security definer set search_path = public as $$
declare cur text; nxt text; why text;
begin
  perform public.expire_chairs();
  select status into cur from public.chairs where id = p_id for update;
  if cur is null then raise exception 'unknown chair'; end if;
  if cur = 'red' then nxt := 'yellow'; why := '이석';
  elsif cur = 'yellow' then nxt := 'red'; why := '복귀';
  else nxt := 'red'; why := '착석'; end if;
  update public.chairs
     set status = nxt, away_started_at = case when nxt = 'yellow' then now() else null end, updated_at = now()
   where id = p_id;
  insert into public.chair_events (chair_id, from_status, to_status, reason) values (p_id, cur, nxt, why);
end $$;

revoke execute on all functions in schema public from public;
revoke execute on function public.pin_status(text) from anon, authenticated;
grant execute on function
  public.verify_pin(text), public.change_pin(text, text), public.set_away_minutes(integer, text),
  public.set_demo_mode(boolean, text), public.set_require_confirm(boolean, text), public.add_chair(text),
  public.remove_chair(text), public.reset_demo(text), public.handle_log(bigint, text), public.handle_all_logs(text),
  public.expire_chairs(), public.tap_chair(integer), public.server_now()
to anon, authenticated;
