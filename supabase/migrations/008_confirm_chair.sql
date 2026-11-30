-- 직원 확인 대기(파란불) 의자를 눌러 직접 빈자리(초록불)로 바꾼다. PIN 필요.
create or replace function public.confirm_chair(p_id integer, p_pin text) returns text
language plpgsql security definer set search_path = public as $$
declare st text;
begin
  st := public.pin_status(p_pin);
  if st <> 'ok' then return st; end if;
  update public.chairs set status = 'green', away_started_at = null, updated_at = now() where id = p_id and status = 'hold';
  if found then
    insert into public.chair_events (chair_id, from_status, to_status, reason) values (p_id, 'hold', 'green', '직원 확인');
    update public.staff_logs set handled_at = now() where chair_id = p_id and handled_at is null;
  end if;
  return 'ok';
end $$;
revoke all on function public.confirm_chair(integer, text) from public, anon;
grant execute on function public.confirm_chair(integer, text) to authenticated;
