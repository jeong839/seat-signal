-- 사이트가 닫혀 있어도 10초마다 시간 초과를 처리한다
create extension if not exists pg_cron with schema pg_catalog;
select cron.unschedule(jobid) from cron.job where jobname = 'seat-expire';
select cron.schedule('seat-expire', '10 seconds', 'select public.expire_chairs()');
