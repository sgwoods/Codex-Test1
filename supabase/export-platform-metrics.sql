-- Owner only: run SELECT in SQL Editor and download results as CSV.
-- Use one day/lane per download if the editor limits rows; verify row counts.
-- Client reports are untrusted, not unique users. At 1,000 keys/day/lane
-- new keys are dropped; this does not rate-limit requests or prevent inflation.
with clock as (select (statement_timestamp() at time zone 'UTC')::date as today)
select today as day, 'platform' as game, 'human' as mode, 'active_accounts' as event,
       n as stage, 'snapshot' as build, l as lane, count(a.account) as total, 0 as seconds
from clock cross join unnest(array[1,7,30]) n cross join unnest(array['dev','beta','production']) l
left join platform_metrics.active_accounts a on a.lane=l and a.last_day > today-n
group by today,n,l
union all
select day, game, mode, event, stage, build, lane, total, seconds
from platform_metrics.daily
order by day, lane, game, mode, event, stage, build;

-- Manual rolling retention: after export, run this block separately every UTC
-- day. Keep today and 89 preceding days (at most 270,000 daily rows).
-- No automatic purge: missed runs retain older rows until the next cleanup.
/*
begin;
delete from platform_metrics.active_accounts
where last_day < (statement_timestamp() at time zone 'UTC')::date - 29;
delete from platform_metrics.daily
where day < (statement_timestamp() at time zone 'UTC')::date - 89;
delete from platform_metrics.quota
where day < (statement_timestamp() at time zone 'UTC')::date - 89;
commit;
*/

-- Disposable local database only, fresh migration. Expect one row with
-- total=2 and seconds=17. Invalid stage and misplaced duration add nothing.
/*
begin;
set local role anon;
select public.record_platform_metric('game_completed','aurora-galactica','human',2,10,'test','dev');
select public.record_platform_metric('game_started','platform','human',0,10,'test','dev');
set local role authenticated;
select public.record_platform_metric('game_completed','aurora-galactica','human',2,7,'test','dev');
select public.record_platform_metric('game_completed','aurora-galactica','human',1000,7,'test','dev');
reset role;
select * from platform_metrics.daily;
rollback;
*/
-- Separately for each player role, BEGIN; SET LOCAL ROLE anon; then try
-- SELECT * FROM platform_metrics.daily; expect permission denied; ROLLBACK.
-- Repeat with DELETE and quota. In a fresh transaction send 1,001 distinct
-- valid builds in dev; expect 1,000 rows, an existing build still increments,
-- and the same build in beta creates a separate row. Roll back.
-- Seed both tables at UTC today minus 89 and 90 days; run retention deletes
-- inside a rollback transaction. Only the 89-day fixture should survive.
