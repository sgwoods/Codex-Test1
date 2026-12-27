# G3.4 offline movement shadow

## Moving threats: predictive braking

Baseline aa332e90972ff449820e654f0a4116e5fe6d8a2f, codex/dec-movement.
Run `node --test tools/movement-shadow/moving.test.js` for four regression
checks or `node tools/movement-shadow/moving.js` to print moving-evidence.json.
The original endpoint experiment below is separate and still checked by
`node tools/movement-shadow/measure.js --check`.

Each policy gets the current dt only. Frozen uses the original resolver;
shadow uses the earlier inertial resolver repeating current dt. Both retain
Professional observation memory across ticks. All three execute with the
same runtime inertial kernel, **not** the production bot actuator.
Braking projects constant axes for ceil(120 ms / current dt) ticks using
observed body displacement or visible bullet velocity. If the preferred
path intersects, try neutral then reversal; otherwise maximize worst clearance
when none is safe. Reconsider every tick. No future frame lengths or turns
are passed to the planner.

Stage 6, x=140, vx=+/-369.6, preferred axis along initial motion. Cross two
directions with 49 offsets (0..96 by 2) and three phases of repeating
1/120, 1/60, 1/30 s. One threat starts 40 px above, moving down 300 px/s
and against the preferred axis at 120 px/s. Turn bodies reverse horizontal
velocity after four ticks. Score first runtime collision within 12 ticks
(233 ms). Each row has 294 paired synthetic trials, not independent careers.

| Tier / threat | Frozen hits | Shadow hits | Brake hits | Saved / new vs frozen | Saved / new vs shadow |
| --- | ---: | ---: | ---: | ---: | ---: |
| Expert body | 110 | 110 | 10 | 100 / 0 | 100 / 0 |
| Expert turn | 74 | 84 | 30 | 44 / 0 | 54 / 0 |
| Expert bullet | 74 | 74 | 0 | 74 / 0 | 74 / 0 |
| Professional body | 42 | 38 | 14 | 40 / 12 | 34 / 10 |
| Professional turn | 26 | 28 | 30 | 22 / 26 | 14 / 16 |
| Professional bullet | 22 | 18 | 2 | 22 / 2 | 18 / 2 |

**Reject for migration.** Professional turns worsen even in aggregate.
For a straight body, Professional sign -1, phase 1, offset 38, braking
keeps moving left and hits on tick five; shadow reverses on tick two and
survives. Both this failure and an Expert save have action traces in the
receipt. Next isolate delayed braking versus Professional's padded clearance.
This replaces hazard selection, not just horizon length. It does not test
natural enemy AI, simultaneous hazards, capture, aiming or lifecycle safety.

## Original endpoint experiment

Baseline f4f64ac7a816484a13bd85067a39f5b91a8fc564. From repo root run
`node tools/movement-shadow/measure.js --check` to assert behavior and compare
the complete deterministic output to evidence.json. Without --check the same
probe prints a new report without reading the snapshot. No browser or build.
runtimeSha256 hashes JSON of the six ordered source texts loaded by shadow.js.

## Experiment

The VM loader follows tools/harness/measure-player-movement-contract.js;
that probe supplies the original six Stage 6 fixtures. The frozen resolver
and direct x assignment come from src/js/05-player-flow.js. The shadow
recompiles the resolver in memory with endpoint expressions replaced by
repeated stepPlayerMovement calls, scaling both speeds by runtime moveMul.
Expert retains one tick; Professional samples two, projecting hazards at
cumulative times. The second dt is supplied, not estimated. Both choices
execute under inertia via updatePlayerControl with injected manual keys,
persona-scaled speeds and independently supplied hold durations. No aim,
firing or career loop. The preferred axis is forced, not chosen by AI.

Trace columns: owner, axis, dt index (120/60/30 Hz), held ms, x, vx.
Synthetic owner switches preserve velocity but restart key duration; neutral
and reversal reset duration too. Tests include dual and single walls, stale
hold and repeated-dt negative controls. This tests an ownership convention,
not actual watch, P2, capture, spawn or pause transitions. Manual execution
and prediction share the runtime kernel, not independent physics models.

## Measurements

All six mirrored controls per tier are false-safe under frozen endpoints.
Even the shadow hits all six. A false-safe means the runtime collision
probe at predicted x misses but the same probe at executed x hits. This
is a diagnostic classification, not a claim the policy declared safety.
Expert can return the preferred axis when all alternatives fail and ignores
bullets if that axis clears bodies. Exact prediction alone cannot fix that.

Each row: six initial conditions (including fixed incoming speed magnitude
369.6 for both tiers), three second timesteps and 49 integer offsets from
-24 through 24 along the preferred direction. One static body or one bullet
starting at y=330 with vy=180. Counts include repeated first ticks, not
independent samples. Hits use runtime bullet advance and body checks with
loss recorded instead of applying death. Only first-tick hits are scored.

| Tier / hazard | Frozen false-safe | Frozen choice hits | Shadow choice hits | Axis changes vs constant dt (shadow) |
| --- | ---: | ---: | ---: | ---: |
| Expert body | 204 | 372 | 372 | 0 |
| Expert bullet | 24 | 252 | 252 | 0 |
| Professional body | 198 | 366 | 366 | 24 |
| Professional bullet | 183 | 231 | 210 | 56 |

Each row has 882 cases, zero shadow endpoint false-safes and zero new hits.
Professional bullet savings are fixture-specific. No migration recommendation.
Next: test earlier braking with observed moving bodies, unknown future dt,
capture onset and actual ownership transitions before career qualification.
