-- 슈퍼 관리자 코드: 로그 콘솔을 열고 PIN·직원 코드·슈퍼 코드를 바꿀 수 있다. 5번 틀리면 60초 잠금.
alter table public.staff_secret add column if not exists super_hash text;
alter table public.staff_secret add column if not exists super_fail integer not null default 0;
alter table public.staff_secret add column if not exists super_locked_until timestamptz;
update public.staff_secret set super_hash = extensions.crypt('__SUPER_CODE__', extensions.gen_salt('bf')) where id = 1 and super_hash is null;

create or replace function public.super_status(p_code text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare s public.staff_secret;
begin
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
revoke all on function public.super_status(text) from public, anon, authenticated;

create or replace function public.verify_super(p_code text) returns text
language sql security definer set search_path = public as $$ select public.super_status(p_code) $$;

create or replace function public.admin_set_pin(p_code text, p_new text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare st text;
begin
  st := public.super_status(p_code);
  if st <> 'ok' then return st; end if;
  if p_new is null or p_new !~ '^[0-9]{4,8}$' then return 'invalid'; end if;
  update public.staff_secret set pin_hash = extensions.crypt(p_new, extensions.gen_salt('bf')), fail_count = 0, locked_until = null where id = 1;
  return 'ok';
end $$;

create or replace function public.admin_set_staff_code(p_code text, p_new text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare st text;
begin
  st := public.super_status(p_code);
  if st <> 'ok' then return st; end if;
  if p_new is null or length(p_new) < 6 then return 'invalid'; end if;
  update public.staff_secret set signup_code_hash = extensions.crypt(p_new, extensions.gen_salt('bf')) where id = 1;
  return 'ok';
end $$;

create or replace function public.admin_set_super_code(p_code text, p_new text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare st text;
begin
  st := public.super_status(p_code);
  if st <> 'ok' then return st; end if;
  if p_new is null or length(p_new) < 8 then return 'invalid'; end if;
  update public.staff_secret set super_hash = extensions.crypt(p_new, extensions.gen_salt('bf')) where id = 1;
  return 'ok';
end $$;

grant execute on function public.verify_super(text), public.admin_set_pin(text, text),
  public.admin_set_staff_code(text, text), public.admin_set_super_code(text, text) to authenticated;
revoke execute on function public.verify_super(text), public.admin_set_pin(text, text),
  public.admin_set_staff_code(text, text), public.admin_set_super_code(text, text) from anon, public;
