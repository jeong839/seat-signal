-- 직원 코드를 알면 PIN(설정 비밀번호)을 새로 정할 수 있다. 5번 틀리면 30초 잠금.
create or replace function public.reset_pin(p_code text, p_new text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare s public.staff_secret;
begin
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
revoke all on function public.reset_pin(text, text) from public, anon;
grant execute on function public.reset_pin(text, text) to authenticated;
