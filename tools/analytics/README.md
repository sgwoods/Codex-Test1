# Platform insights

Open index.html directly in a modern browser. No server, dependencies,
credentials, network requests or persistent storage. View example uses
fictional data; importing replaces it. Reload to clear the view.

Use the owner's Supabase SQL Editor CSV download of daily UTC aggregates.
Keep exports private and outside version control. Do not export identities
or grant dashboard users database access. Required header, in order:

```csv
day,game,mode,event,stage,build,lane,total,seconds
2026-02-28,orbit,human,game_completed,3,v1,beta,2,200
```

UTF-8, up to 10 MiB, one record per line. Quoted commas and doubled quotes
are supported. Use YYYY-MM-DD, lowercase game slug or platform, nonempty
build, dev/beta/production, stage 0-999 and integer counts. Coalesce absent
seconds to 0. Seconds sum durations only for game_completed and
game_abandoned (0-86400 per event). Duplicate records add together.
Invalid imports leave the previous view in place.

Dates are inclusive UTC. Missing days are omitted, not inferred as zero.
Starts count only game_started; watch_started and replay_started are
separate events. Human starts include solo and rival games. Peak stage uses
positive stage_reached counts only. Mean seconds divides summed seconds
by all completed and abandoned events in scope, not starts. No cohort,
unique visitor or session tracking is possible from this export.

Run `node --test tools/analytics/analytics.test.cjs` from the repo root.
Manual smoke: open offline, inspect example, select production and demo
for no matches, reset, import the sample (mean 100), then try an invalid
header and confirm the sample remains visible.

## Activation and limits

Disabled by default. Before enabling, test [migration](../../supabase/add-platform-metrics.sql)
in isolation, enable Cron, run [daily cleanup setup](../../supabase/schedule-platform-metrics.sql),
check cron.job_run_details after 00:10 UTC and verify counts with the
[owner export](../../supabase/export-platform-metrics.sql), and review access and usage.
Only then build with AURORA_ANALYTICS=1 (dev only). Settings opt-in
is per browser and lane. Opt-out stops future reports, not existing data.
Run NODE_PATH=/path/to/node_modules node tools/analytics/check-db.cjs
with a disposable installation of @electric-sql/pglite from repo root.

Only registered solo/rival starts use the existing authenticated RPC session.
The private table retains the latest UTC day per account and lane, not a play
history. Daily cleanup removes inactive accounts after 30 UTC days and counters
after 90; without cleanup storage persists. Account deletion cascades.
The CSV active_accounts rows encode window length in stage (1/7/30 days
including today). Never add snapshots across lanes or days. Guest starts use
no analytics identifier. Provider HTTP logs may still include IP addresses.
No unique guest count, exact people count or historical active-user series.

Counts are directional: consent, stale sessions, offline play, quota and
blocked requests affect coverage. Durations include pauses. No retries.
Anonymous counts can be inflated. The 1,000 daily buckets/lane cap does not
limit requests. At 100 games/day and ten events per game expect about 30,000
monthly calls. Monitor project usage, egress and pg_total_relation_size
including indexes before changing plans; never generate keepalive traffic.
