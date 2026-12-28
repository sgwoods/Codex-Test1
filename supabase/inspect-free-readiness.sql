-- Owner only, in the intended project's SQL editor. No identities or raw scores.
-- A missing relation or permission is a blocker, not a zero. Keep output private.
begin read only;
set local statement_timeout = '15s';
with boards as (
  select game_key, user_id from public.scores
  union all
  select game_key, user_id from public.game_scores
), summary as (
  select game_key, count(*) as total, count(user_id) as signed_in,
         count(*) filter (where b.user_id is not null and u.id is null) as orphaned
  from boards b left join auth.users u on b.user_id = u.id group by game_key
)
select now() as measured_at, pg_database_size(current_database()) as database_bytes,
       (select count(*) from auth.users) as account_count,
       (select count(*) from public.profiles) as profile_count,
       (select jsonb_agg(to_jsonb(s) order by game_key) from summary s) as boards,
       (select jsonb_object_agg(relname,relrowsecurity)
        from pg_class where oid in ('public.profiles'::regclass,
          'public.scores'::regclass,'public.game_scores'::regclass)) as rls_enabled,
       to_regprocedure('public.submit_platform_score(text,text,bigint,integer,text)')
         is not null as score_function_present;
commit;
