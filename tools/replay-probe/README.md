# G4.2 | Aurora offline divergence probe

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
