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
separate events. Automated means every nonhuman mode. Peak stage uses
positive stage_reached counts only. Mean seconds divides summed seconds
by all completed and abandoned events in scope, not starts. No cohort,
unique visitor or session tracking is possible from this export.

Run `node --test tools/analytics/analytics.test.cjs` from the repo root.
Manual smoke: open offline, inspect example, select production and demo
for no matches, reset, import the sample (mean 100), then try an invalid
header and confirm the sample remains visible.
