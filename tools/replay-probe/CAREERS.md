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

## G5.3 cutoff follow-up (2679676e)

Run `node tools/replay-probe/ladder-caps.js`. Both Professional + Expert
lanes careers matched ladder.json at tick 36000 and cleared without
intervention under a 72000-tick ceiling. That brings the original arm to
7/10 clears with extended observation. Keep the original capped data intact.

| Seed | Last kill tick before cap | Gap (s) | Ready / outside aim / urgent hold | Clear tick | Final shots / score / lives |
| --- | ---: | ---: | ---: | ---: | ---: |
| 81006 | 35070 | 15.50 | 10669 / 9027 / 1332 | 39942 | 313 / 7840 / 1 |
| 81009 | 35795 | 3.42 | 11198 / 9870 / 1021 | 36945 | 290 / 6380 / 3 |

Kill proxy: decrease in live aliens after a step. Counts are cumulative
ticks through cutoff, not independent missed shots. Ready requires a
selected target, empty shot slot, expired cooldown and cadence. Urgent
hold counts only aligned, formation-eligible opportunities. These were
slow finishes, not permanent stalls; no evidence here that removing
the hold is safe.

## G5.3 offline lane intervention (2679676e)

Run `node tools/replay-probe/ladder-panel.js` for 34 pairs, including
exact comparisons against the ten archived Advanced controls. Same source
hashes as ladder.json. Each arm starts fresh; only effective safeLane*
fields change in the treatment VM. Same 36000-step cap, fixed 60 Hz or
the four-step sequence above. Held-out 82001-82006 repeat across timing
and personas, not independent samples. All 68 careers ended naturally.

| Persona / seeds / timing | Median score | Stage 3 reached | Enemy-shot endings | Clears | Score wins |
| --- | ---: | ---: | ---: | ---: | ---: |
| Advanced 81001-10 fixed | 2795 to 7750 | 0 to 10 | 9 to 2 | 0 to 8 | 10/10 |
| Advanced held fixed | 2895 to 7365 | 2 to 6 | 3 to 1 | 0 to 5 | 5/6 |
| Advanced held variable | 2175 to 7400 | 0 to 6 | 5 to 1 | 0 to 5 | 6/6 |
| Professional held fixed | 1870 to 7070 | 0 to 6 | 5 to 0 | 0 to 6 | 6/6 |
| Professional held variable | 1520 to 7540 | 0 to 5 | 2 to 1 | 0 to 5 | 6/6 |

Treatment minus control scores in ascending seed order, same row order:

~~~text
3780 6510 4360 4930 5460 5200 5950 3310 1660 6710
-120 5880 5340 3690 6530 2040
5840 4210 6860 5670 5110 2590
6790 4630 4650 5110 7030 4580
5630 6800 4500 5860 3930 6560
~~~

In 13-galaxy-guardians-gameplay-adapter.js, guardiansPersonaEffectiveCfg
borrows Expert defaults and Professional firing/target settings for
stage-one Advanced but preserves the Advanced name. The Expert-only lane
gate therefore stays off. Enabling it lets guardiansPersonaMoveAxis
consider predicted shot and dive motion together over 0.65 seconds
before reactive avoidance. This isolates planner access, not individual
deaths: changed movement also changes firing opportunities and later threats.
Enemy-shot endings count terminal causes only. Advanced now rivals Expert
on the original panel; this is not a calibrated skill ladder. Keep offline.
Next replay the fixed 82001 regression against its variable counterpart
(+5840), then compare all tiers on new seeds before considering adoption.
