# Guardians paired Watch | Jan 2 2027

Controller sources from e781eeb3 (unchanged on main 8e677be0), seeds
86001-86010, identical 43200 tick limit at 60 Hz and three-stage target.
Run node tools/replay-probe/paired.js --check, then
node tools/replay-probe/browser-paired.js dist/dev/index.html with a local
dev build. Tested dev 1.4.2.1 build 1407 (5e82e353); harness requires all
three hashed source texts in the bundle. No bundle is changed on disk.

Expert 8 clears, median 7790. Predictive lane 10 clears, median 7380.
Dive pursuit 10 clears, median 7725. Pursuit outscored lane 7/10 and
Expert 4/10. No scoring superiority claim; hold gameplay changes.

Chromium matched pursuit on all ten seeds: full selected trace digest,
ticks, score, lives and ending. Injected candidate and Watch launch in
an intercepted page, blocked other requests, stepped the real Watch adapter
at fixed dt, drew every 600 ticks. Not menu, real-time rendering, RNG or
physical control testing. Compare a broader cohort before tuning.
