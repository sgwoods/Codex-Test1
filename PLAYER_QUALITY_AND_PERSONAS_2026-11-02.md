# Player Quality And Persona Follow-Through

Cycle started November1,2026 at22:16UTC. User budget: quality1h,
movement2h, persona evidence1h, Guardians1h. This is local development,
not authorization to merge, publish, change accounts, or write shared scores.
Baseline0b37614f. One lead and two isolated specialists; maximum two heavy
browser jobs. Main remains in review-pipeline custody pending a focus decision.

## Player Quality

Compact HUD reserves22px, uses fixed11px values/9px labels, and places
Guardians STAGE in a fourth DOM column.104 display fixtures and four
return-to-Aurora checks pass in the specialist bundle. Board geometry matches
baseline in all104 cases. Opening Guardians sprites remain clear of the compact
band by at least1px in six compact configurations; later dives are not certified.
Physical touch/safe areas/native fullscreen and eight-digit scores remain open.

Name-entry recording tail retains only eligible actually-started finite cues,
using recorder/session identity, ended callbacks,150ms drain, duration+500ms
watchdog and15s absolute cap. Restart/exit remains immediate. Crops and assets
are unchanged.40new behavior tests plus10cancellation tests pass;14new tests
fail on baseline.20candidate browser cases pass: unattended7.001-7.004s;
Enter stop150-154ms after source end; restart/exit isolation passes.
Two fresh baseline captures produced no usable recording and remain rejected.
Prior accepted baseline files were rehashed; this is not a fresh paired matrix
or acoustic/full-phrase fidelity certification. Issue247 remains separate.

Combined quality checkout: /private/tmp/aurora-quality-cycle-nov01.
Preview http://127.0.0.1:8008/, build1266/0b37614f dirty,23:45:25UTC.
It contains HUD/audio and focused Watch keyboard activation, not experimental
movement.49focused HUD/audio tests and six Watch keyboard source tests pass;
simulation including recording-tail, keyboard and parser tests, and docs pass.
Earlier fast gates pass, but the01:37UTC escalated fast run fails the existing
detached-child test (cleanup incomplete rather than verified;58/59tests pass).
The failure is retained; the02:04UTC serial fast recheck passes. Final03:01UTC
fast then fails the detached shutdown-handler child case atmanaged-child.test.js:294
(cleanup incomplete,58/59pass). No further repeat is used to claim acceptance;
issue259 remains a blocking reliability problem. Simulation/docs still pass.
Initial sandboxed fast run failed process inspection and is retained separately.
Independent HUD source/evidence review found no blocking issues in tested scope.

## Movement Experiments

Private checkout: /private/tmp/aurora-inertia-nov01. The shared human movement
kernel predicts and executes bot motion, including persona speed, virtual hold,
wall width, acceleration and braking. Human oracle remains unchanged. Lifecycle
review identified stale virtual holds and an inactive manual-velocity regression;
corrections are isolated and tested. Controller parity harness now loads actual
movement-width source instead of omitting a newly required dependency.

A2:100careers, frozen original900s budgets and matched/reserved seeds.
All five aggregate panels fail; first-seed safety also fails.

| Persona/panel | Control median | A2 median |
| --- | ---: | ---: |
| Beginner matched | 7,235 | 5,445 |
| Intermediate matched | 21,995 | 5,915 |
| Expert matched | 102,020 | 101,475 |
| Expert reserved | 97,780 | 87,895 |
| Professional matched | 240,785 | 160,140 |

The A2 first-loss observer exactly reproduces non-audio events and mechanical
snapshots. It identifies current-position vertical filtering missing enemies
that cross into collision during the subsequent enemy update; inertia also
requires braking earlier. A3 adds observed-velocity prediction and a120ms
Expert horizon. A3 completed100careers: Expert matched median294,590 and reserved
272,195, with10/10 reaching75k and8/10 budget-censored in each panel. Both fail
the unchanged early-loss gate. Beginner/Intermediate/Professional retain A2's
regressions, so all five aggregate panels fail. These are private rejected trials.
No individual high score compensates for a failed safety gate.

A4 narrows inactive velocity reset to automated ownership. A5 activates the
Expert predictor in early combat stages. Selected91001/91009/93010 survive900s
with no active losses, scoring207280/295520/333350; selected diagnostic seeds
are not a fresh distribution. A6 tests a common predictor with frozen horizons
40/80/120/180ms by tier and retained Professional beam-risk policy. It is not
qualified or enabled. A6 completed100careers with the following results:

| Persona/panel | Median | Range | Stages | Alive at budget | Frozen gate |
| --- | ---: | --- | --- | ---: | --- |
| Beginner matched | 19,295 | 5,140-52,990 | 2-9 | 0/10 | Fail |
| Intermediate matched | 53,495 | 35,210-151,120 | 5-24 | 0/10 | Fail |
| Expert matched | 165,580 | 63,830-325,620 | 10-49 | 5/10 | Pass |
| Expert reserved | 249,570 | 116,810-333,350 | 20-50 | 8/10 | Pass |
| Professional matched | 311,040 | 146,430-329,400 | 25-49 | 9/10 | Pass |

The whole candidate fails. Beginner adds early deaths and both lower tiers
exceed absolute destruction totals (35>31 and36>34). Professional reaches150k
in9/10 and200k in8/10, but one capture-terminal run replaces a previously
censored run. Aggregate gate pass is not a claim of per-seed nonregression.
Wizard remains deferred/unranked. All alive-at-budget scores are lower bounds.

Exposure explains why score improvement alone is insufficient. Intermediate's
median observed run grows from80.65s to229.23s, while total destructions rise
from34 to36; active collisions actually fall from34 to29. Destructions per
observed minute fall from2.45 to0.81. Beginner also improves aggregate exposure
(2.52 to1.69 destructions/minute), but adds early failures on individual seeds.
These are descriptive rates across different stage exposure, not causal safety
estimates, replacements for frozen gates, or permission to waive them.
Professional has zero active losses in A6, yet one career ends through capture.
The next safety work must therefore cover beam onset and reserve management,
not merely increase collision margins or tune score targets.

![Shared prediction versus matched control](reference-artifacts/analyses/persona-score-history/aurora-shared-prediction-comparison.png)

Capture outcomes are a separate resource constraint. A6 Expert91003 reaches
63,830/Stage10 then loses its last ship to capture, despite zero active collisions
and zero captured-fighter destructions. Four completed captures and three hostile
conversions, without rescue, exhaust reserves. The export now records terminal
capture separately; historical destruction metrics are not silently redefined.
A7 is a separately frozen Expert unrescued-capture latch experiment:74 focused
tests and the first-seed gate pass. Its100-career panel is complete. Expert
matched median267,400 (range193,750-313,090), with10/10 alive at budget; reserved
median259,365 (range128,330-333,350), with7/10 alive. All20 Expert runs exceed75k.
The three reserved terminations are still capture-driven. Other tiers preserve
A6 outcomes; the whole candidate fails the lower-tier gates. Professional remains
unchanged. The legacy Rival missing-latch-field restore edge is corrected in A8.

The Professional observer reproduces all non-audio events and mechanical
snapshots. Seven local recorded-action beam replays match358 intermediate frames
with zero player/target position or velocity error. For the terminal capture,
the latest tested successful constant-axis intervention starts50ms earlier.
At beam activation all three immediate actions capture; the risk latch is set.
These counterfactuals omit other enemies, bullets and later career effects.
They justify a bounded approach-anticipation experiment, not a survival claim.

A8 is the frozen visible-boss approach experiment:140 focused checks pass,
including57 new corridor/restore checks. Independent115-check review confirms
15 failures against A7. It reads observed boss position/velocity, not hidden
future targets; lower-tier horizons and human physics remain unchanged.
All100 careers completed against the original frozen gates:

| Persona/panel | A8 median | Range | Stages | Alive at budget | Gate |
| --- | ---: | --- | --- | ---: | --- |
| Beginner matched | 19,295 | 5,140-52,990 | 2-9 | 0/10 | Fail |
| Intermediate matched | 53,495 | 35,210-151,120 | 5-24 | 0/10 | Fail |
| Expert matched | 169,655 | 110,740-313,090 | 20-49 | 9/10 | Pass |
| Expert reserved | 186,075 | 161,770-333,350 | 30-50 | 10/10 | Pass |
| Professional matched | 241,545 | 160,730-322,600 | 30-49 | 10/10 | Fail |

There are no A8 Expert/Professional terminal captures. However, Professional
destructions rise10>8 versus control; all ten reach150k but only five reach200k.
Expert matched survival drops10/10 to9/10 versus A7, while reserved improves
7/10 to10/10. Both Expert medians fall versus A7. This is a capture/survival/
aiming tradeoff, not an accepted upgrade. Whole A8 remains rejected. Existing
gates are unchanged; a future survival/lower-tail contract must be prospective.

![Visible approach, whole candidate rejected](reference-artifacts/analyses/persona-score-history/aurora-capture-approach-comparison.png)

## Guardians

Initial bounded matrix passes10/11 checks, with zero page errors or post-boot
score writes. Focused Watch Enter incorrectly starts human play. The narrow fix
consumes Enter/Space on the Watch control before generic launch and ignores repeat
activation. Six source regressions and the expanded12/12 browser matrix pass.
Real Tab plus Enter/Space, three repeat keydowns and release match quiet-click
Watch positions, score, lives, shots and events across600 ticks. Tested runtime
source exactly matches the embedded quality build; no movement experiment included.
The other cases cover pointer Watch, controlled stage completion/loss/respawn,
terminal results/restart, per-game ownership and four viewport switchbacks.
Forced lifecycle fixtures do not establish natural-career, live persistence,
full replay, audio fidelity or Guardians skill-ladder acceptance.

A real four-second Guardians Watch export retains game/persona metadata and
score milestones30/60/90, but the original harness session parser drops identity.
The scoped repair initially passes25 actual-source tests. Independent review
then catches Aurora's post-start opening spawn and an old-shot false positive
in native exit verification. Both are repaired;34 checks pass and seven fail
against the preserved prior methods. Opening parsing is bounded to the immediate
post-start spawn; firing is bound to the new human session and Space interval.
A fresh replay from the exported
configuration matches all16 quarter-second score/lives/stage checkpoints, selects
Guardians Advanced Watch/game scope, and leaves both score stores unchanged.
Original game identity is recorded in export events, not original quarter-second
ownership snapshots. This is measured semantic-prefix agreement, not full-state
or full-career equivalence. Conflicting identity and unsupported Rival replay fail
explicitly; unidentified legacy sessions deliberately default to Aurora.
Five fresh native recording attempts, including approved serialized and redraw tests,
stalled the audio clock and produced
empty WebM; movie playback checks were not reached. This failure is retained,
not replaced by synthetic video. Semantic session replay and native recorded
movie playback are separate acceptance claims.
An earlier requested serialized attempt was rejected as a duplicate and never
executed. Approved process inspection later confirmed no owned browser jobs;
the new serial attempt still failed. A corrected draw-only diagnostic completes
140 public-hook redraws without errors, yet its clock remains0.005333s and all
chunks remain empty. Missing drawing alone does not explain the failure.
An earlier specialist diagnostic called lexical draw from page scope and failed;
it is retained as a method defect, not valid differential evidence. No audio-graph
substitution or synthetic video was used. Native playback/exit remain unqualified.

## Evidence And Remaining Work

Primary private packet: private-artifacts/five-hour-cycle-nov01 in the main
checkout. A1 through A8 bundles, source identities, raw receipts and failed
observations are separate immutable packets. Export recomputes outcomes and
gates, verifies exact100tuples, and binds each raw receipt to its frozen arm.
History now contains47panels/1010observations, preserving all prior27/510 unchanged.
Lead export verification checks all100 A8 bindings and recomputes outcomes/gates.
Independent A7 reproduction completed; independent A8 reproduction did not
finish its bounded assignment and has no completed receipt. No independent A8
acceptance is claimed. The source/model review and lead verification are separate.

G3.4: complete current panels and lifecycle qualification before migration.
G2: finish append-only distributions and chart review after verified exports.
G5.3: bounded12-case lifecycle/score-isolation matrix passes; replay check underway.
G6.2: recording-tail fix has bounded evidence, not full acoustic acceptance.
G1/G4: detached-child containment(issue259) and full-state replay remain open.
The toolbar focus fix awaits human approval in the existing gate; do not bypass.

## Recommended Next Block

Separate quality delivery from experimental movement. Reconcile the reviewed
quality patch with the returned pipeline HEAD, rerun review/CI, and keep hosted
lanes unchanged unless explicitly authorized. Native recording evidence and
issue259 containment remain separate acceptance boundaries.

For G3.4, stop parameter sweeps and measure joint aiming/capture/collision
decisions at the first changed encounter. Preserve A8 as a rejected experiment.
Proposed additional criteria for the next frozen candidate, not retroactive
changes: no new terminal before the matched control's observed survival bound
(one simulation tick tolerance); no new terminal capture; no additional early
Stage1/2 losses; report equal-prefix losses and scores alongside unchanged gates.
Equal time exposure does not imply equal worlds or stage exposure. Any relaxed
noninferiority criterion needs a new preregistered decision and evidence.

Reserve94001-94010 for a future four-persona/two-arm80-run matrix, after bounded
Watch/Rival owned-tick checks and frozen source/method thresholds. Those seeds
have not been run in this cycle. Do not reuse a viewed seed set as fresh evidence
after retuning. Proposed two-hour allocation:15min contract/classifier freeze,
15min lifecycle/owned-input checks,70min matrix at measured capacity,20min audit.
If estimated execution exceeds that window, declare a smaller exploratory scope
before launch or report incomplete; never drop slow careers to obtain a pass.

Full-state replay, physical devices, Wizard, broader off-machine recovery and
production promotion remain later blocks. The latest local archive is not an
iCloud upload or a new lost-machine recovery drill.

The report HTML passes eight desktop/mobile chart/layout checks and uses Aurora's
existing palette. Lavish opening returned server500 twice; no interactive review
session or feedback monitoring was established. The local HTML remains usable.
