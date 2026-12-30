# G3.4 offline movement shadow

## Step 4: Professional slowdown guard

Local codex/joint2 baseline 2679676eb6dbbc2d5d49c7d5924bbfe20458a9e6.
Policy and independent generator frozen in ab82fcff before evaluation.
Run `node tools/movement-shadow/guard.js` to reproduce guard-evidence.json,
`node --test tools/movement-shadow/*.test.js` for 16 tests and
`node tools/movement-shadow/measure.js --check` for the endpoint snapshot.
Prior receipts unchanged. No runtime policy change.

On the consumed 5a49f14c panel, all 15 joint-only losses against padded
included primary body contact. Joint continued on tick two while padded
stopped commanding forward motion. The receipt retains both action traces,
contact flags and the guard replay. These are not A8 career divergences.

When every constant axis intersects the reversal envelope, guard averages
two worst clearances: nominal linear motion and lateral body motion anywhere
between stopped and observed velocity. Vertical and bullet motion remain
linear. Repeat current dt through the 120 ms horizon. No future cadence,
turn, seed or hazard label is given to the resolver. On the consumed panel
the slowdown-only prototype scored 104 hits and 13 new vs joint; averaging
the last two timesteps with equal scenario weighting scored 101 and nine
new. Current dt with equal scenario weighting scored 102 and seven new.
Those exploratory comparisons informed selection, not confirmation.

Independent xorshift32 streams 0x2679676e, 0x9e3779b9 and 0x243f6a88
each generate 150 primaries per type, matched alone and with a bullet.
Same physical ranges as the previous panel, but distribute 18 extra time
units at random over 12 one-unit ticks capped at four (unit 1/120 s).
No reused primary fixtures. Three streams are separate, matched rows are
not independent. All three are now consumed.

Control columns: **hits / saved by guard / new guard hits**. Repairs count
joint-only losses against padded that guard survived.

| Panel | Trials | Guard | Joint | Padded | Repairs |
| --- | ---: | ---: | --- | --- | --- |
| Consumed single | 900 | 40 | 42/3/1 | 54/17/3 | 3/6 |
| Consumed pair | 900 | 62 | 60/4/6 | 78/21/5 | 4/9 |
| Independent single | 1350 | 51 | 52/5/4 | 66/20/5 | 5/10 |
| Independent pair | 1350 | 74 | 74/5/5 | 96/27/5 | 5/10 |

**Reject migration.** Guard halves fresh regressions against padded but
trades five simultaneous saves for five new hits against joint. One fewer
hit overall is not convincing evidence of better safety. Next compare
multi-step steering on a new split. No natural career, Watch/Rival handoff,
capture transition, lower-tier or browser qualification.

## Simultaneous threat diagnosis

Baseline 5a49f14c0cb2c2aacbbc12840870ca047ee4e428, codex/dec-movement.
Candidate and fresh generator committed at 8026493e before fresh evaluation.
Run `node tools/movement-shadow/joint.js` to reproduce joint-evidence.json;
`node --test tools/movement-shadow/*.test.js` verifies all moving panels.

All 22 previously held-out padded losses against shadow first diverged on
tick two, reversing while shadow continued or held neutral. At first contact, replay the
runtime collision check separately on each threat at the same endpoint.
Then rerun from spawn without the secondary bullet. Six single and six
paired straight-body hits persist alone. The other ten paired losses are
secondary bullet hits during body turns; all survive without that bullet.
These are mirrored trials, not 22 independent trajectories. Divergence
identifies a decision to inspect, not proof that changing it alone suffices.

On these consumed failures, simply vetoing projected direct contact (falling
back to padded if unavoidable) repaired none. The joint alternative keeps
padded behavior whenever any constant axis clears the unpadded reversal
envelope. Otherwise it maximizes the worst physical clearance across all
threats using observed linear velocities, still repeating only current dt.
It repairs all 12 straight-body cases and two of ten secondary hits. No
fixture identifiers, future inputs or tuned thresholds enter the controller.

Fresh: deterministic LCG seed 0x5a49f14c, 300 trajectories per primary type,
each replayed alone and with a bullet. Shuffle three copies of 1..4 ticks
of 1/120 s (250 ms total). Randomize direction, offset 0..96, initial speed
180..385, lateral speed 80..200, fall 280..380, turn tick 2..6, bullet
spacing 18..64, speed 50..180 and y 280..300. No retuning after evaluation.

Control columns: **hits / saved by joint / new joint hits**.

| Panel | Trials | Joint hits | Padded | Shadow |
| --- | ---: | ---: | --- | --- |
| Development single | 882 | 22 | 20/14/16 | 84/68/6 |
| Development pair | 882 | 22 | 28/14/8 | 134/118/6 |
| Consumed single | 1152 | 62 | 70/22/14 | 132/74/4 |
| Consumed pair | 1152 | 78 | 94/26/10 | 203/137/12 |
| Fresh single | 900 | 42 | 54/18/6 | 106/67/3 |
| Fresh pair | 900 | 60 | 78/27/9 | 148/100/12 |

**Reject for migration.** The nine fresh pair regressions against padded
split four straight and five turning bodies; none were two-bullet trials.
Next investigate multi-step steering for secondary bullet conflicts on a
new split. Synthetic Professional-only encounters do not establish natural
career, capture, or aiming safety. This fresh panel is now consumed.

## Professional padded braking

Baseline 6682ee8c94f42748c16656398beaf5815e53559e on codex/dec-movement.
Candidate and simulator cbee6115. Run `node tools/movement-shadow/paired.js`
to print paired-evidence.json; `node --test tools/movement-shadow/*.test.js`
checks both moving receipts. Original endpoint check below remains separate.

Professional only: apply 12 px body and 8 px bullet margins to both axes.
Instead of assuming lateral motion continues, expand each body's horizontal
interval by absolute observed vx times elapsed projection time. Vertical
motion stays linear; bullets are ballistic. Repeat current dt for the same
120 ms horizon as below. Keep a padded-clear preference; otherwise maximize
minimum margin over all three constant axes, ranking unpadded envelope
contacts last. No future dt, turn flag or split enters the policy.

Development reuses the single-threat grid below. Pairs add a simultaneous
bullet 42 px behind the primary along the preferred axis, y=285, moving
95 px/s along preference with the same fall speed. This yields body+bullet,
turn+bullet and two-bullet trials. Held-out offsets are odd 1..95, all
four phases of [3,1,4,2]/120 s, primary horizontal speed 165, fall speed
345 and reversal after three ticks. Still 12 ticks (250 ms held out).
Code was fixed before viewing holdout results, committed afterward due
to an index permission retry. Treat this split as consumed.

Each control column is **control hits / saved by candidate / new hits**.
Repair counts track earlier brake-only losses against shadow, not net gains.

| Panel | Trials | Padded hits | Frozen | Shadow | Brake | Repaired |
| --- | ---: | ---: | --- | --- | --- | --- |
| Development single | 882 | 20 | 90/70/0 | 84/66/2 | 46/44/18 | 28/28 |
| Development pair | 882 | 28 | 129/101/0 | 134/110/4 | 46/36/18 | 16/18 |
| Held-out single | 1152 | 70 | 141/85/14 | 132/68/6 | 114/68/24 | 48/48 |
| Held-out pair | 1152 | 94 | 211/135/18 | 203/125/16 | 114/48/28 | 19/25 |

**Reject for migration.** All 28 original regressions were repaired but
two new single failures appeared on development and 22 new failures
against shadow across held-out trials. In the retained held-out straight
body example (sign -1, phase 2, offset 37), padded reverses on tick two
and hits on tick five while shadow survives. Next investigate unnecessary
reversals on straight approaches with a fresh split. These scripted
collisions do not qualify real enemy motion, aiming, capture or careers.
Expert remains unchanged and is not part of this new panel.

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
