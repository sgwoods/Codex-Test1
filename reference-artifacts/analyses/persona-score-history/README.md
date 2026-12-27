# Persona Score History And Process Review

Updated November 2, 2026. Includes retained policies and unshipped experiments.
No release was published by this cycle. All scores below are measured, not estimated.

## Current Inertia Experiments

The November1-2 cycle starts with two100-career private experiments on baseline
`0b37614f`: A2 actuator alignment and A3 Expert observed-motion prediction.
Neither is enabled or released. All five aggregate gates fail in each experiment.
A3 Expert medians rise to294,590 matched and272,195 reserved, with10/10 reaching
75k in each, but both panels introduce early deaths. Other tiers regress under
the new actuator. Better medians do not override safety or lower-tail failures.

![Private inertia experiments, rejected](aurora-inertia-comparison.png)

The history now contains47 panels/1010 observations. A11a-d through A15a-d append
500 observations; all prior27 panels/510 observations remain exactly unchanged.
These history IDs are distinct from the local experiment names A2 and A3.
Raw exports bind each row to its source bundle, scenario, runner and session,
then recompute outcomes and the unchanged gates before publication as evidence.
The later A6 common predictor raises all four matched medians, but Beginner and
Intermediate fail the unchanged gates. Expert's two panels and Professional pass
their aggregate gates; one Professional capture-terminal regression remains.
A7 adds an Expert unrescued-capture budget: matched median267,400 with10/10
alive at budget; reserved median259,365 with7/10 alive. Both Expert aggregate
gates pass, but lower-tier failures persist and the whole candidate is rejected.
Three reserved careers still terminate; anticipation of beam onset remains open.
All100 rows are complete, not selected successful runs. See the
[cycle report](../../../PLAYER_QUALITY_AND_PERSONAS_2026-11-02.md).

![Common predictor, not qualified](aurora-shared-prediction-comparison.png)

![Capture budget, whole candidate still rejected](aurora-capture-budget-comparison.png)

A8 anticipates the visible capture approach. Expert matched/reserved medians
are169,655/186,075, with9/10 and10/10 alive at900s. Professional median241,545
has10/10 alive, all reaching150k and five reaching200k. No Expert/Professional
terminal captures remain, but Professional destructions10>8 fail its frozen gate;
lower-tier failures persist. Expert matched survival and both medians regress
versus A7. This is a rejected tradeoff, not a replacement runtime. All100 rows,
including failures, are included; conditional beam models are not full careers.

![Visible approach, whole candidate rejected](aurora-capture-approach-comparison.png)

## Retained Policy Result

The Expert body-veto experiment passes matched and reserved historical,
build1256 / `16baa705`, and build1257 / `cb70121e` snapshot nonregression gates.
This qualifies a private derived candidate, not a released build. Matched median
81,275 ->102,020 and75k attainment6/10 ->7/10; reserved median97,780 and8/10
attainment are unchanged. Destructions fall32 ->29 and34 ->29. One reserved
seed (93007) regresses. The build1257 / `cb70121e` 100-run qualification passes;
this score panel makes no live P2 mode-parity or human-actuator feasibility claim.
[Current report](../persona-calibration-nov01/CURRENT-BUILD.md).

After separate natural lifecycle qualification and independent review, the exact
policy was integrated locally on November1. The combined fresh-build seed91001
reproduces131,920/Stage24 with identical non-audio events and mechanical snapshots.
See [integration and player-quality report](../../../PLAYER_QUALITY_2026-11-01.md).
This is not a hosted release, human-actuator equivalence or a general ladder pass.

![build1257 / cb70121e matched distributions](aurora-current-build-comparison.png)

![Expert candidate, matched and reserved panels](aurora-expert-veto-comparison.png)

Before the inertia experiments, the history contained27 panels and510 observations.
A10a/A10b test all four
personas on matched build1257 / `cb70121e` snapshot arms; A10c/A10d add reserved Expert arms.
All prior410 observations, including A9 build1256 panels, remain unchanged.
Natural lifecycle repeats are excluded. The30 other-persona pairs preserve
non-audio events and mechanical snapshots (visual effects excluded). Professional median240,785 is a
900-second lower bound: all ten candidate observations are censored.
The new100-run panel has23 censored observations:20 Professional and3 candidate Expert.
Earlier A6e/A8a and A6f/A8b
are paired controls/candidates on a historical bundle, not new release versions.
Other tiers were not retested in these panels. Three candidate observations are
budget-censored. Production1.4.2 is unchanged; next beta remains on hold.

## Historical October 20-22 Result

October22: Stage2-only trial rejected. No new900-second distribution was run;
this chart remains the accepted policy evidence, not an October22 retest.
See [Stage2 assessment](../persona-calibration-oct22/STAGE2-ASSESSMENT.md).

![Current ladder and matched old-policy control](aurora-current-ladder.png)

A6a/A6b/A6c contain30 distinct Professional runs: all reach150k,28reach200k,
all survive the900-second budget. A6a versus A3c and A6c versus A3d are matched
comparisons. A6c also measures all four tiers on the integrated source.
Expert median81275 meets the central score range but only6/10reach75k.
At that checkpoint, Professional consistency was a bounded local keeper while
Stage2 throughput and live-account acceptance were open. That is historical
release status, not the current beta checklist. The then-history had13panels/250runs.
See [keeper report](../persona-calibration-oct20/CAPTURE-RESCUE-KEEPER.md).

## Aurora

![Aurora persona score distributions](aurora-score-history.svg)

A1-A6 are local policy snapshot identifiers, NOT release version numbers.
A3a, A3b and A3c are the same source on different seed panels. A2 versus A3a
and A3c versus A4/A5 are matched-seed comparisons. Other panels show historical
distributions with different seeds, not controlled causal estimates.
No missing persona result is carried forward. No Wizard measurements exist.
Rejected16-second Stage2 trials are excluded: they do not share the900-second
full-game protocol and must not be mixed into these distributions.

The A3b Professional median186715 lies between two groups: five runs score
57910-123300 and five250130-358820. No run is near the median. Five of ten reach
150k, not the adopted eight-of-ten target. A larger median is not consistency.
Time-limited runs are right-censored: plotted scores are observed lower bounds,
not eventual final scores. Ten seeds are diagnostic, not a precise success-rate
estimate. A1->A2 Beginner changes may reflect seed variation, not a policy gain.

A4 is now REJECTED. On the same 89001-89010 seeds, retained A3c has median
301975 versus A4 214465, a 29.0% decrease. Six scores decrease and four rise.
Both reach150k in6/10 and have one early destruction. The short Stage2 gate
passes only for the rejected candidate; it does not establish full-game quality.

A5 preserves the rejected two-step observed-motion trial. Its median289075
is below matched A3c301975,despite minimum102170 and improved target89003.
Destruction totals fall10->3 but captures rise25->33; these are counts across
different survival durations,not rates. See ../persona-calibration-oct20/
LOOKAHEAD-TRIAL.md. Neither rejected trial changes the retained runtime.

## Guardians

![Guardians persona score distributions](guardians-score-history.svg)

Guardians has a different score scale. G2 is a runtime-VM panel with one browser
cross-check, not ten browser playthroughs. Its receipt lacks an exact controller
hash; that provenance gap is explicitly marked. Do not infer a current full
skill ladder from Expert-only evidence. No fabricated values fill missing tiers.

## Historical Process Findings

The capture/rescue repair above addresses the weak-tail mechanism. The findings
below explain the earlier failed trials and remain useful process lessons.

1. **The controller is coupled, but experiments were isolated parameters.**
   A small movement change alters firing columns, kills, bullet availability,
   target selection and subsequent encounters. Finding the first difference
   did not prove it caused the final scoring gap. Deadband7 improved one seed
   but exposed a collision on another. Narrow aim and both clearance trials
   also failed. None of these four recent trials delivered an accepted repair.
2. **Avoidance reasons are not decision traces.** `lower_field_evade` records
   a detected body even when bullet avoidance can choose the action. Missing
   complete bullet poses, alternative actions and winning branch prevent exact
   replay. We tested before measuring the safe alternatives at the failure.
3. **The early and later safety policies differ.** Early avoidance uses lanes
   and enemy-center crossing; later avoidance retains collision-box clearance.
   Opposing divers can alternate the selected threat. The later resolver checks
   a one-step endpoint, not swept moving-body collision. These are actual
   controller limitations, not reasons to weaken enemies or give extra lives.
4. **The Stage2 'safety' gate combines different requirements.** It requires
   no worse losses AND no lower score than Expert on each16-second seed. Zero
   losses with2820 versus4250 fails throughput, not safety. Per-seed short-window
   dominance does not itself define human Professional skill or full-game
   reliability. The gate remains unchanged; any contract change needs a
   documented product decision and replacement evidence, not a convenient waiver.
5. **We optimized visible summaries instead of the weak tail.** The retained
   later hazard policy improves matched median156705->190630 and minimum
   57810->100830, but150k attainment stays5/10. Current new-seed results are
   strongly split. Median alone concealed the work still required.
6. **The process encouraged repeated short loops.** The lead reused a broader
   later-stage filter before recognizing it also changed detection onset208->236.
   Review caught that confound. Criteria were not always frozen before a run;
   dirty snapshots shared build labels; latest summaries could omit outcomes.
   This is process debt we must fix, not more tuning work for the user to approve.
7. **Beta has independent blockers.** Live signed-in persistence is unverified;
   the skill ladder is incomplete; human/automated movement equivalence is not
   proved; final integration and exact-package checks remain. Persona tuning
   alone cannot make the release ready.

## Recommended Reset

1. Freeze the retained source and distribution history. No further parameter
   sweeps. Define separate safety, throughput, long-run reliability and control
   equivalence results while preserving existing pass/fail requirements.
2. Capture one complete opposing-hazard encounter: source/build/scenario hash,
   seed, tick, player/enemy/bullet poses and velocities, controller state, chosen
   branch and left/hold/right candidate scores. Preserve the primary replay.
3. Prove replay fidelity against the recorded action and collision. Add mirrored,
   boundary and fully-cleared-body cases using actual collision rules.
4. Test one joint alignment/safety policy with unchanged weapons, enemies and
   lives. Predeclare the acceptance criteria. Run the existing gate first, then
   a matched full-game panel and a reserved fresh panel if it passes.
5. Report lower-tail scores, deaths, completion/time-limit status and attainment
   alongside the median. Diagnose low-tail encounters rather than tuning to
   whichever seed failed most recently. Do not weaken Expert to create ordering.
6. In parallel, review scoring acceptance and release documentation read-only.
   Resume live score checks only with the permitted signed-in browser available.
   Maintain one runtime editor. No new gameplay experiment was run this turn.

## Maintain This Graphic

`node tools/harness/build-persona-score-history.js` validates source records,
rebuilds history.json, and renders the SVG charts without private sessions or network.
The [Nov1 exporter](../persona-calibration-nov01/EXPORT.md) first verifies the
completed100-run private panel and writes allowlisted public data. The append
guard requires47 panels/1010 observations and an exact hash of all27 prior panels.
PNG files are presentation copies; SVGs are the canonical documentation graphics.
To regenerate PNGs use a local Sharp installation, for each game:
`sharp(inputSvg).png().toFile(outputPng)`. The current PNGs were visually checked.

For every accepted persona-policy version and release candidate:
- Append a new immutable measurement packet and importer entry. Never overwrite
  earlier measurements. Retain rejected trials separately with explicit status.
- Record exact source/build/scenario/controller hashes, lane/version, mode,
  game, seed panel, starting stage/ships, time budget and measurement method.
- Store individual score/stage/outcome/simulation-time records. Require an
  explicit terminal status; unknown is visibly marked, never treated as gameover.
- Run all four personas on the same reserved panel for full-version comparisons.
  Partial runs remain explicitly missing, even if a persona's code is unchanged.
- Preserve raw evidence provenance. Rebuild this graphic and inspect it in the
  same work packet; link it from ACTIVE_WORK.md and the release assessment.

history.json contains1010 observations across47 panels and hashes of its input
files. hazard-outcomes.json restores older terminal status from preserved raw packets,
checked against their recorded SHA256 and seed/score identity. Historical gaps
are disclosed; this backfill is not a claim of full coverage for every old build.

Related investigations: ../persona-calibration-oct20/STAGE2-DEADBAND.md,
STAGE2-COLLISION.md, HAZARD-ARBITRATION.md and REVIEW.md in that folder.
# October 22 Matched Safety Result

The new comparison adds20 full-game observations: retainedA6d and rejectedA7.
Professional median326720->316660 fails the frozen nonregression floor.
No runtime change was accepted. Other tiers were not tested in this packet.
The history now contains15 panels and270 observations.

![Matched safety comparison](aurora-safety-comparison.svg)
