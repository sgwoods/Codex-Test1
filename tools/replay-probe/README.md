# G4.2 | Offline divergence probes

Jan 2 2027, main 8e677be0: historical *-evidence.json receipts below remain
unchanged. Same-build tests now compare *-current.json. Aurora and rescue
outputs differed only in source hashes before repointing (rescue also hashes
its own test file). Guardians' 720-tick tape includes source hashes: serializing
the new capture with the historical sources header reproduced the original
digest exactly. Do not refresh on a behavioral difference without review.

## Same-build Guardians ticks

Baseline 8a0df621619baa95c93051833705734f90b22fcd, Node v26.15.1, from root:

    node --test tools/replay-probe/ticks.test.js
    node tools/replay-probe/ticks.test.js --report

The test compares two independent captures and checks ticks-evidence.json.
The report command only prints measurements. The full tape is regenerated
in memory; the receipt retains its SHA-256, source and probe hashes, final
counters and first differences. This is separate from the historical Aurora
experiment below, not a fix for its mismatches.

Capture loads the complete Guardians pack, adapter and runtime in a Node VM.
Seed 1979, Advanced Watch, stage 1. Call updateGalaxyGuardiansDevPreview
720 times at 1/60 s. Observe actual dt, resolved input and personaMemory at
stepGalaxyGuardiansRuntime entry, then all enumerable simulation data and
RNG draw count on return. The RNG function itself is replaced on restore
by the runtime generator advanced from rngSeed by that count.

Fresh VMs consume the JSON tape from launch and after tick 360. Recorded
mode supplies pre-step persona memory because the adapter mutates it before
stepping. Regenerated mode instead runs the persona function, verifies its
decision against the tape, then steps with that verified input. Neither mode
injects expected post-step state during playback. Both matched every tested
tick through player loss and wave reset: 270 points, 2 lives, 8 shots, 7 hits,
37 events and 20 RNG draws. Null means no difference.

First unequal post-step field (one-based tick, object traversal order):

| Independent change | Tick | Field |
| --- | ---: | --- |
| Omit persona memory writes | 1 | state.personaMemory |
| Suppress first fire | 9 | state.stats.shots |
| Double tick 100 duration | 100 | state.t |
| Restore without first 8 RNG draws | 361 | draws |
| Same RNG fault, compare world only | 387 | state.nextDiveAt |

The checkpoint itself is not compared; tick 361 is the first resumed step.
Ignoring the RNG cursor hides the error until a dive is scheduled at 8.5482
instead of 8.1716 seconds. This supports retaining the cursor explicitly.

Scope: fixed-step offline adapter capture, not a browser session export.
Release metadata uses defaults; shell sync, event mirroring and audio are
disabled. No rendering, wall-clock scheduling, manual controls, pause,
stage transition or cross-build equivalence tested. Next test variable
frame durations and a natural stage boundary with shell state included.

## Historical Aurora slice

From checkout root, Node v26.15.1, no dependencies or writes:

    node tools/replay-probe/measure.js
    node tools/replay-probe/measure.js --check

The second command asserts the entire evidence.json report including method,
runtime source, archive and trace SHA-256s. CI runs only the first command,
so behavioral asserts gate pull requests without pinning source hashes. Baseline f4f64ac7a816484a13bd85067a39f5b91a8fc564.
Trace digest covers JSON of all post-step checkpoints, including cursor and input
state. The archive path is the first hashes key. No copied session metadata.

## Replay boundaries

- src/js/02-replay-telemetry.js resetSession/exportSession records events and
  sampled snapshots; persistLocalReplay stores a movie blob, not simulator state.
- tools/harness/run-gameplay.js specFromSession infers config, seed and ordered
  key edges, not a restored world. The probe executes that parser in a VM.
  src/js/90-harness.js start supports controlled initialSimT; advanceFor calls
  update with bounded steps and a possible shorter final step, then draws.
  Neither the browser harness nor its clock is run here.
- probe.js extracts baseline functions into fresh VMs, following the movement
  contract harness pattern. Stage 3 challenge starts at the first snapshot
  (0.010 s), archived player over current boot defaults, no enemies. Through
  6 s use 75 key edges excluding Enter release, preserve ties, apply before
  first step ending at or after event time. Only whole steps. Emulate shell
  held flags and first downAt using event milliseconds; performance.now is
  step-end milliseconds. 05-player-flow keyHeldMs reads that independent clock.
- In 10-gameplay order: decrement player timers, updatePlayerControl (actual
  mapping, width and movement), shoot and updatePlayerBullets from 05-player-combat.
  Manual only; persona disabled, logging and sound inert. No collision targets,
  immediate DOM side effects, stage changes or RNG consumers.

## Results

At 30/60/120 Hz, independent reruns and JSON restores after first movement
and first live projectile matched all subsequent checkpoints exactly within
each rate. Compare gameplay state after every step, not the changed event
list; report first unequal field in player/stats/bullets order. At 60 Hz:

| Mutation | First tick | Field | Control vs changed |
| --- | ---: | --- | --- |
| Delay first left press one step | 64 | x | 204.0633 vs 204.89 |
| Drop first Space press | 116 | cd | 0.095 vs 0 |
| Restore tick 64 without keyState | 65 | x | 202.5753 vs 201.9353 |

Historical agreement **fails**: 9/12 subsequent x samples differ at every
rate (last completed tick, rounded to two decimals). First observed at 1.512 s:
181.15 archived vs 194.36/187.72/188.76. 13 shots vs 17 archived. These are
not exact divergence times or causal diagnoses: historical build, missing
initial velocity/timers, unknown frame phase and absent enemy hits freeing
bullet slots confound comparison. No cross-rate equality claim.

## Missing contract

00-boot snapshot now includes RNG state, rounded clocks, velocity and cooldown
(absent in this older opening), but counts cannot restore projectile trajectories,
enemy identities or capture links. Held-key ages, reset state, queued edges and
precise clock phase are not reconstructed by that snapshot. Next capture a
same-build post-update checkpoint with versioned pack/config, RNG streams,
unrounded world and timer state, stable entity references, input cursor and
clock offsets plus exact subsequent dt/edge ordering. Restore in a fresh full
adapter and compare per-step against uninterrupted play across pause, restart
and transitions. This isolated slice does not qualify full G4.2 or G4.3,
Watch/Rival, movie playback, visual or audio fidelity.
### Aurora input transport

Run `node --test tools/replay-probe/input.test.js`. At 30, 60 and 120 Hz
the isolated player simulation captured timestamped edges and state digests,
replayed after JSON transport and resumed with a key held. Removing the
first edge diverged on its consumption tick. Mismatched source maps were
rejected. This is a same-source round trip, not historical fidelity or
browser capture; it omits enemies, scheduling and stage transitions.


## Aurora variable-step world replay

Baseline 5939c0eff66f7f0e15e4cad0a0f5028c44fa5e8a, Node v26.15.1:

    node --test tools/replay-probe/aurora.test.js
    node tools/replay-probe/aurora.test.js --report

aurora-evidence.json retains source and method SHA-256s and a trace digest
(SHA-256 of the JSON array of per-frame JSON SHA-256s). Frames regenerate
in memory. Seed 1979, direct stage 3 spawn, player (140,340), controlled
clock. Reuse the historical session above as input only: 372 movement/fire
edges in archive order, applied by step end with recorded press timestamps.
Cycle 1/120, 1/60, 1/30, .013 and .019 seconds. No forced enemy deaths,
timer skips or injected stage changes in the control.

The VM calls stepAuroraRuntime with actual pack rules, entity construction,
enemy updates, collisions, scoring, challenge resolution and stage flow.
Each frame retains dt, edges, structured clone of the entire runtime state,
external clocks, keys, RNG cursors and per-step logged events. Compare
enumerable data recursively without rounding, world first then external
state then events. A fresh VM replays from spawn or the post-tick 1400
checkpoint; neither reads expected state to advance subsequent ticks.

Both matched through tick 1800 (32.52 s). Challenge clear 1264, transition
started 1345, stage 4 spawned 40 live enemies at 1509. Final score 6600,
70 shots, 37 hits, 38 live enemies and one enemy bullet.

| Independent fault | First tick | First unequal field | Expected / observed |
| --- | ---: | --- | --- |
| Add 20 ms to remaining transition after 1508 | 1509 | world.stage | 4 / 3 |
| Increment gameplay RNG state after 1508 | 1509 | world.e.0.id | 890639815 / 496934768 |
| Replace spawn dt .013 with 1/60 | 1509 | world.simT | 27.261667 / 27.265333 |

Scope: same-build simulation, not historical agreement or native browser
capture. Synthetic step schedule and shell key dispatch; release metadata
and preferences use defaults, reference audio disabled, cosmetic randomness
seeded separately (17). No rendering, starfield updates, storage, audio,
commentary or browser event loop. Equality checks values, not alias identity.
One challenge-to-regular transition only; test a normal clear, capture links,
pause/resume and native frame timing before generalizing.

See [Guardians natural career qualification](CAREERS.md) for G5.3.
## Aurora capture, rescue and pause

Baseline a0188c6e4a3920e2e77200fa6aa41593b11b0cbd, Node v26.15.1.
Run from the checkout root:

    node --test tools/replay-probe/aurora.test.js tools/replay-probe/rescue.test.js
    node tools/replay-probe/measure.js --check
    node tools/replay-probe/rescue.test.js --report

Nine tests and the historical check passed. rescue-evidence.json records
source, fixture, method and trace hashes using the world probe format.
The earlier stage 3 trace is unchanged; only its method hash was refreshed.

Controlled stage 1 fixture, seed 1979: use resized playfield settings,
retain one formed column-6 boss with 1 HP, start the script at index 10
and 29.59 s, and postpone formation shots (99 s). No gameplay state edits
after setup in the control. Run 950 variable steps using the preceding
schedule. Call the shell toggleGameplayPause before steps 81, 111, 781
and 801. Send Space down/up on 736/737. Actual script dives, beam contact,
projectile collision, carrier release and automatic docking resolve in
stepAuroraRuntime. No direct capture or award calls.

Capture began at 48, completed at 122. The single shot released the fighter
at 758. Auto-dock awarded dual mode before stage clear on 848 (1400 points).
Both pauses froze the world and external state except pause flag and wall
clock for 50 total steps (17.1633 s wall vs 16.26 s simulation). Launch
and restores after 90 (paused beam), 400 (carried) and 790 (paused dock)
matched to the end. The comparator now checks the index of p.capBoss by
object identity in the enemy array, in addition to recursive field values.

| Checkpoint fault | First tick | Expected / observed |
| --- | ---: | --- |
| Detached equal-valued boss after 90 | 91 | enemy index 0 / -1 |
| Lost pause after 90 | 91 | boss x 137.43247 / 137.40844 |
| Expired dock timer after 800 | 801 | stage 1 / 2 |

This is a staged encounter, not a natural career or browser recording.
Structured clones preserve shared references; the JSON trace digest alone
does not. Other aliases, native pause UI/audio, focus changes, held keys
across pause and other capture outcomes are not qualified.
