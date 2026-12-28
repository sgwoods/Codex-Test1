# G3.4 offline movement shadow

Baseline f4f64ac7a816484a13bd85067a39f5b91a8fc564. From repo root run
`node tools/movement-shadow/measure.js --check` to assert behavior and compare
the complete deterministic output to evidence.json. Without --check the same
probe prints a new report without reading the snapshot. No browser or build.
CI runs it without --check so only the behavioral asserts gate pull requests.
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
