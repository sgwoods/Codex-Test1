-- Run once as SQL Editor owner. Do not expose this schema through the API.
begin;
create schema platform_metrics;
revoke all on schema platform_metrics from public, anon, authenticated, service_role;

create table platform_metrics.daily (
  day date not null,
  game text not null,
  mode text not null,
  event text not null,
  stage integer not null,
  build text not null,
  lane text not null,
  total bigint not null default 1,
  seconds bigint not null,
  primary key (day, lane, game, mode, event, stage, build)
);

-- One serialized writer per UTC day/lane; quota includes all build variants.
create table platform_metrics.quota (
  day date not null,
  lane text not null,
  buckets integer not null default 0 check (buckets between 0 and 1000),
  primary key (day, lane)
);
alter table platform_metrics.daily enable row level security;
alter table platform_metrics.quota enable row level security;
revoke all on platform_metrics.daily, platform_metrics.quota
  from public, anon, authenticated, service_role;

-- One last-play date per registered account and lane. No per-game history.
create table platform_metrics.active_accounts (
  account uuid references auth.users(id) on delete cascade,
  lane text,
  last_day date not null,
  primary key (account,lane)
);
alter table platform_metrics.active_accounts enable row level security;
revoke all on platform_metrics.active_accounts from public, anon, authenticated, service_role;

create function public.record_platform_metric(
  p_event text, p_game text, p_mode text, p_stage integer,
  p_duration integer, p_build text, p_lane text
) returns void language plpgsql security definer set search_path = '' as $$
declare
  utc_day date := (statement_timestamp() at time zone 'UTC')::date;
  used integer;
begin
  -- Ignore malformed samples without echoing input or disclosing quota state.
  if (p_event in ('platform_open','game_selected','game_started','stage_reached',
                  'game_completed','game_abandoned','watch_started','replay_started','runtime_error')
      and p_game in ('platform','aurora-galactica','galaxy-guardians-preview')
      and p_mode in ('human','watch','rival','demo','test','replay')
      and p_stage between 0 and 999
      and p_lane in ('dev','beta','production')
      and octet_length(p_build) between 1 and 96
      and case when p_event in ('game_completed','game_abandoned')
               then p_duration between 0 and 86400
               else p_duration is null or p_duration = 0 end
     ) is not true then return; end if;
  if p_build collate "C" !~ '^[A-Za-z0-9][A-Za-z0-9._+ -]*$' then return; end if;

  insert into platform_metrics.quota(day, lane) values (utc_day, p_lane)
    on conflict do nothing;
  select buckets into strict used from platform_metrics.quota
    where day = utc_day and lane = p_lane for update;

  if p_event='game_started' and p_mode in ('human','rival') and p_game <> 'platform'
     and auth.uid() is not null then
    insert into platform_metrics.active_accounts as a(account,lane,last_day)
      select id,p_lane,utc_day from auth.users where id=auth.uid() and is_anonymous is false
      on conflict (account,lane) do update set last_day=excluded.last_day
      where a.last_day < excluded.last_day;
  end if;

  update platform_metrics.daily
    set total = total + 1, seconds = seconds + coalesce(p_duration, 0)
    where day = utc_day and lane = p_lane and game = p_game and mode = p_mode
      and event = p_event and stage = p_stage and build = p_build;
  if found or used >= 1000 then return; end if;

  insert into platform_metrics.daily(day, lane, game, mode, event, stage, build, seconds)
    values (utc_day, p_lane, p_game, p_mode, p_event, p_stage, p_build, coalesce(p_duration, 0));
  update platform_metrics.quota set buckets = buckets + 1
    where day = utc_day and lane = p_lane;
end;
$$;

revoke all on function public.record_platform_metric(text,text,text,integer,integer,text,text)
  from public, anon, authenticated, service_role;
grant execute on function public.record_platform_metric(text,text,text,integer,integer,text,text)
  to anon, authenticated;
commit;
