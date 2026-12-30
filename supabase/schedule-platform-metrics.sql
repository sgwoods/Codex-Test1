-- Owner only, after add-platform-metrics.sql and enabling Supabase Cron.
begin;
create or replace function platform_metrics.expire_counts() returns void
language sql security invoker set search_path = '' as $$
  delete from platform_metrics.active_accounts
    where last_day < (statement_timestamp() at time zone 'UTC')::date - 29;
  delete from platform_metrics.daily
    where day < (statement_timestamp() at time zone 'UTC')::date - 89;
  delete from platform_metrics.quota
    where day < (statement_timestamp() at time zone 'UTC')::date - 89;
$$;
revoke all on function platform_metrics.expire_counts() from public, anon, authenticated, service_role;
select cron.schedule('aurora-metrics-retention', '10 0 * * *',
                     'select platform_metrics.expire_counts()');
commit;
select jobid, schedule, active from cron.job where jobname='aurora-metrics-retention';
