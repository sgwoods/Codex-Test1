# G5.3 Guardians natural careers

Source baseline 8978d591; exact source hashes and results in careers.json.
Run `node tools/replay-probe/careers.js --check` from the repository root.
Seeds 1979 and 42719, three default ships, fixed 60 Hz and repeated
1/120, 1/60, 1/30, 1/120 second steps. Each pair starts at stage one,
first with the preview default, then with a harness-only three-stage cap.
No stage, death or completion injected. Stop on game over or fail at 36,000 ticks.

| Adapter persona | Preview clears / 4 | Long final stages | Long clears / 4 |
| --- | ---: | --- | ---: |
| Novice | 4 | 2,2,2,2 | 0 |
| Advanced | 2 | 2,1,1,2 | 0 |
| Expert | 4 | 3,3,3,3 | 4 |
| Professional | 1 | 1,1,1,2 | 0 |

All 32 natural endings reproduced after JSON restoration at tick 120.
Compare regenerated input every subsequent tick and world plus RNG draw
count every 60 ticks, on stage/life changes and at termination. Changes
are [tick, stage, lives]. Four conditions per cap share two seeds, not
independent samples. This tests the runtime and persona input, not native
movie playback, browser timing, scoring persistence or physical controls.
Keep preview status. Compare Expert and Professional hazard response on
held-out seeds before adjusting policy. Do not infer Aurora skill from these runs.
