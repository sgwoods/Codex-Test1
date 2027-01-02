# C2 | January 2, 2027

Offline harness on main dfdd6770. Chromium 145.0.7632.6, local dev
1.4.2.1 build 1407 (5e82e353), not a new production build. The input HTML
SHA-256 in aurora-panel.json also identifies the pause run. Both intercept
the app URL, block all other requests and start fresh sessions.

    node tools/replay-probe/aurora-panel.js dist/dev/index.html
    node tools/replay-probe/pause-browser.js dist/dev/index.html
    node tools/replay-probe/paired.js --extended --check

## Aurora

Matched 91001-91010, 900 simulation seconds at 60 Hz, not independent
replication on new seeds. Medians agree with PLAYER_QUALITY_2026-11-01.md.
Rows in aurora-panel.json. Runs still active at cutoff are lower bounds.

| Profile | Min | Median | Max | Still active |
|---|---:|---:|---:|---:|
| Beginner |5770|7235|37650|0|
| Intermediate |2560|21995|43220|0|
| Expert |54130|102020|326150|2|
| Professional |197300|240785|356660|10|

Expert reached 75k seven times; Professional reached 150k ten times and
200k nine times. No multiplier or tuning change. Next test fresh seeds.

Pause is hidden during automatic fullscreen. P paused, Escape exited
fullscreen, P resumed. In cabinet mode pointer clicks focused canvas;
Enter on the focused button and P retained button focus. Each pause held
position and simulation time for 350 ms. Left movement recovered on resume.
Not a test of OS background suspension or natural capture events.

## Guardians

extended.json: 87001-87020, no timeouts. Same policies as PAIRED.md.
Expert 16 clears / median 7270; lane 18 / 7790; pursuit 17 / 7625.
Pursuit beat lane on only 8/20 and Expert on 12/20. The earlier ten-seed
pursuit advantage over lane did not generalize. Hold promotion. Inspect
the two lane losses and confirm lane in Chromium before reconsidering.
