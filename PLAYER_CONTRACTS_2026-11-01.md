# Player Contracts Follow-Through

November 1, 2026. User authorized merging PR265 and then priorities2/3/4:
movement qualification, narrow-screen controls and measured ending audio.
PR265 merged at `3439042ec7716033ebd3ed9e4b95eb942e3083f9`.
Lead branch: `codex/player-contracts-nov01`. No hosted game publication, beta,
account/score mutation or database changes are included.

## G3.4 Movement Qualification

The human movement arithmetic is extracted to the pure `stepPlayerMovement` in
`src/js/05-player-flow.js`. Human key-age selection, ownership, spawn/reset gates,
firing and operation order remain unchanged. Attract and persona actuators remain
unchanged. This prepares a shared calculation; it does not enable inertial bots.

`tools/testing/player-movement.test.js` executes the actual extracted calculation
against the frozen pre-extraction3439042e human oracle:17,010 exact comparisons
cover single/dual bounds, velocities, neutral/reversal/tap thresholds and seven
timesteps, plus1,200 mixed-timestep trace updates. Alias, opposing-key, firing,
restored-lane and lifecycle ownership cases bring the suite to23 tests.
These are deterministic behavior checks, not human reaction or subjective feel
measurements. The actual-source Expert115-test suite and mode parity also pass.

The private proposal uses human acceleration/deceleration with existing persona
speed multipliers and correspondingly scaled tap speed. Six forced static-hazard
cases execute the frozen Expert policy, proposed movement and actual colliders.
All six expose a false-safe endpoint. At1/60s, a ship moving right at369.6 selects
hold to avoid a body atx133. The old actuator holdsx120; inertia instead reaches
x124.312 and collides. The mirrored case does the same. Neutral is not stationary.

Decision: retain the behavior-preserving extraction, **do not enable bot inertia**.
Both Expert one-step and Professional two-step prediction must use the same
movement calculation on copied velocity/intent state before migration can be
qualified. Subsequent lifecycle and unchanged full-career gates remain required;
passing these six diagnostic cases alone could never establish qualification.
No persona thresholds, speed caps, targeting, firing or scoring were retuned.

Evidence:
- `private-artifacts/movement-contract-nov01/movement-contract-2026-11-01T20-16-18-828Z-YrnzRR/report.json`:
  final executable diagnostic, source/method hashes, six failures and limitations.
- `tools/harness/measure-player-movement-contract.js`: reproducible actual-source
  diagnostic; its regression test requires the retained counterexample.
- `private-artifacts/movement-contract-nov01/career/gameplay-2026-11-01T20-15-41-215Z-mzM0A5/`:
  isolated Expert91001,900-second maximum, Stage1/three ships, natural game over
  at131,920/internal Stage24. `comparison.json` verifies exact non-audio events
  and mechanical snapshots against the retained integrated candidate. This is
  one regression repeat, not a new score panel or a bot-inertia career.
- `harness-artifacts/test-runs/simulation-2026-11-01T20-13-51-103Z-T4MKsi/`:
  focused movement/Expert/lifecycle tests and mode parity pass.

The existing27-panel/510-observation persona history remains unchanged; no new
capability claim is made from the extraction or forced diagnostic.

## Narrow Controls

The compact layout exposes both rails, places portrait controls above the board
and short-landscape controls beside it. Interactive rails no longer have
aria-hidden ancestors. Enter/Space on native toolbar buttons no longer bubble
into game-start shortcuts; the pilot close button follows the same rule.
Board/canvas geometry and desktop button rectangles remain unchanged.

Review found a gap in that guard: Chrome focuses a toolbar button on mouse
click, so later gameplay Space/Enter went to the button. Mid-game Space then
toggled mute/pause again instead of firing, and game-over Enter and replay
Space were also swallowed. The check only tested after clicking the canvas,
so it missed this. Now a pointer press on a rail button does not move focus.
Keyboard Tab/Enter/Space activation and panel focus are unchanged. The check
now clicks mute and pause mid-game and fires with Space without clicking the
canvas. It also tests game-over Enter after a mute click and replay Space
after opening replays by mouse. With the base receipt, all eight sizes pass
on the review build. The same build without the guard fails all seven
compact cases at the pointer-focus assertion. That unguarded run had no
receipt, so its desktop case stopped earlier at the retained logo overlap. The replay check opens
an empty catalog; recorded-replay playback is not exercised.

Specialist acceptance passes320x568,390x667,390x844,844x390 and1100x1000:
60 movement checks and10 fire/release checks, keyboard reachability and Pilot,
Help/Settings bounds. At320x568 there is13px between controls and board. The
original eight guest paths now pass48 movements/eight firing-release checks.
The baseline fails all five layout cases. Retained evidence is under
`private-artifacts/movement-contract-nov01/narrow-controls/`.

An intermediate guest run failed because the helper's preboot preference setup
ran inside an opaque child frame. Restricting initialization to the top window
fixes the cause; a behavioral helper regression exercises both contexts. Errors
are not filtered. Earlier failures remain retained. Physical touch, notched-device
safe areas, screen readers, OS focus and real authentication are not qualified.
Existing landscape HUD truncation and desktop logo overlap are not claimed fixed.
Combined-build acceptance is recorded separately from specialist-only results.

Independent review identified390x500 outside the original matrix. A retained
negative fixture reproduces21px overlap there and at620x500. A short-height rule
uses32px control rows (rather than44px), leaving3px clearance. Expanded specialist
acceptance passes all eight sizes, including621x500; original five control/board
rectangles remain unchanged. Qualification does not extend below the tested
500px portrait floor, below320px width, or to nonzero physical safe-area insets.

## G6.2 Ending Audio

Twenty controlled observations are retained under
`private-artifacts/movement-contract-nov01/ending-audio/`:16 warm/cold x
unattended/Enter/restart/Rival cases and four longer Enter observations.
Six behavioral method tests pass;84 raw artifacts were hash-checked. The source
audit confirms all31 runtime JS files and24 canonical audio assets were unchanged
in the measurement checkout. The integrated human-only extraction is separate.

The current4.2s ending finishes2.779-2.806s before recorder stop. In the longer
Enter cases, actual name-entry source-ended events occur2.008-2.026s after the
recorder stops, with nonzero bus PCM during the omitted tail. Restart cancels the
ending and the old timer does not stop the new recording. Actual P1->P2 handoff
and final loss are exercised, but not natural careers or P2->P1 return.

Decision: no crop, theme, volume or timing retune. Recommend a separate bounded,
session-scoped recording-tail extension for an actually started finite results
cue, preserving restart cancellation and an upper time limit. The demonstrated
recording omission is distinct from an unproven wrong-asset/full-phrase claim.
Issue247 remains open. PCM is post-volume bus output, not device-speaker evidence;
native WebM includes its keepalive, and observed latency is load-conditioned.

Preserved reference signal analysis is at
`private-artifacts/player-quality-nov01/final-loss-offline/` with verified PCM,
envelope and spectrum hashes. Source duration14s is not a musical phrase boundary;
energy remaining after the crop is not by itself proof of wrong playback.

## Integration Status

Local work only; current cycle PR/CI are pending. The earlier merged PR265 does
not qualify these follow-up changes. Combined build1265/3439042e dirty passes
`integrated-narrow/summary.json` (five sizes) and `integrated-guest/summary.json`
(eight paths) under the current evidence root. An independent reviewer then
identified a390x500 overlap outside that matrix; the repaired eight-size matrix
is checked separately in `integrated-narrow-expanded/summary.json`.
All eight combined cases pass. A combined warm-unattended audio smoke also passes
in `integrated-audio-smoke/`; it is not another full matrix or fidelity claim.
Preview `http://127.0.0.1:8004/` serves the isolated checkout
`/private/tmp/aurora-player-contracts-preview-nov01`, build1265/3439042e dirty,
built20:42:25UTC. `preview-receipt.json` binds source/bundle/HTTP hashes; PID91665
and working directory were checked. No hosted lane was changed.

Latest focused suites pass: simulation `20-37-20-370Z-1LD0T1`, docs
`20-37-56-723Z-V1Ii3v`, fast `20-38-28-077Z-qn8Yqc` under the November1
`harness-artifacts/test-runs/` folders. Python signal tests also pass separately.

Independent movement review found no blocking runtime defect and reproduced the
career comparison:4,499 non-audio events and1,225 mechanical snapshots match.
Its held-age trace coverage concern was addressed by accumulating elapsed time
and asserting monotonicity within each hold. The review does not establish natural
human handoff or full-state/cosmetic equality. Full bot migration remains blocked.

The first fast run `fast-2026-11-01T20-19-44-518Z-VQpIWa` failed the existing
detached-shutdown-child cleanup assertion: reported incomplete, expected verified.
The unchanged repeat `fast-2026-11-01T20-21-00-565Z-Br5kqC` passed. Both receipts
are retained. This intermittent result is not a fixed cleanup issue or a waived
test; issue259/general process containment remains open. No cleanup code or
assertion was changed in this cycle.
