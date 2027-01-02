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

## G5.3 paired skill ladder

Baseline a3d07bb1 runtime, source fingerprints and individual outcomes in
ladder.json. Run `node tools/replay-probe/ladder.js --check`. Seeds 81001
through 81010, 60 Hz, three ships, three-stage harness, ten-minute cap.
The four native adapter personas see the same seed list. The fifth arm
copies only effective Expert safeLane* settings into Professional in its own
VM. Inputs change the subsequent world, so threats need not stay identical.

| Profile | Final stage 1 / 2 / 3 | Clears | Capped | Median observed score |
| --- | --- | ---: | ---: | ---: |
| Novice | 3 / 5 / 2 | 0 | 0 | 3645 |
| Advanced | 5 / 5 / 0 | 0 | 0 | 2795 |
| Expert | 0 / 1 / 9 | 7 | 0 | 7695 |
| Professional | 8 / 0 / 2 | 0 | 0 | 1810 |
| Professional + Expert lanes | 0 / 0 / 10 | 5 | 2 | 7160 |

The lane planner is a strong contributor, not the whole gap. Professional
improved on all ten paired scores, but did not outrank Expert. Seeds 81006
and 81009 still had seven and one enemies at cutoff. Scores include partial
runs, not inferred endings. Next measure time since last kill and suppressed
fire for those cases, then repeat on unseen seeds and variable timing.
Advanced lost nine runs to shots; investigate separately. No live tuning.

## C2 cutoff follow-up

Baseline 13be7e39. Run `node tools/replay-probe/stalls.js --check`.
Current source hashes in stalls.json include the newer metrics adapter;
both ten-minute result rows still match ladder.json exactly. Last unchanged
enemy-count intervals were 930 and 205 ticks with six and two fire inputs.
idleReady counts visible, off-cooldown, no-shot, non-reset ticks without
fire, not a claim about aim, cadence or deliberate suppression.

Same-seed reruns with a 43,200 tick ceiling cleared naturally at 39,942
(81006, score 7840) and 36,945 (81009, score 6380). These are slow finishes,
not permanent stalls. Only the two censored Professional + Expert lanes
cases were extended. Preserve the original ten-minute results; compare
all arms with equal budgets on held-out seeds before considering tuning.
