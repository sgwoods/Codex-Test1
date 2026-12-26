# Aurora architecture review

Decision record for baseline `3439042e`, branch `codex/dec-architecture`.
Static inspection only. The November packet and October comparison provide
history, not current performance or release evidence. No benchmark, model
inference, deployment, pipeline or application change is implied.

**Decision:** keep one integrating lead, bounded specialists and the current
browser product. Invest first in reproducible inputs and independent evidence.
Try local search assistance separately. More autonomous writers would amplify
the cost of shared state before solving the problem that makes results hard
to compare: two players can issue the same direction and move differently.

## System and failure boundaries

Paths below are relative to this revision; numbered runtime files live in
`src/js/`. Counts from tracked paths, `wc -l` and parsed package scripts:
31 runtime files, 20,729 JS lines including shared code, 482 npm scripts,
519 tracked files under `tools/harness/` and 18 under `tools/testing/`.
Files are not test cases. Size indicates where to inspect, not defect rate.

| Boundary | Evidence and consequence | Recommended contract and proof |
| --- | --- | --- |
| Assembly | `tools/build/build-index.js:8155-8170` gathers JS into an inline script. Filename order and shared identifiers are dependencies even without imports. `00-boot.js` (3,539 lines) binds DOM controls at :43 and reads legacy preferences at :446-469. | Inventory initialization order and global writers before extraction. Check duplicate bindings and boot the actual assembled page with empty and legacy storage. Keep the output format until parity. |
| Shell and clock | `90-harness.js:2353-2401` schedules the live frame loop despite its name. `10-gameplay.js:260` dispatches playable or preview adapters. Removing the harness wholesale could stop play. | Move scheduling ownership to the shell behind an injected clock; keep instrumentation as an observer. Compare frame counts, pause/resume and background-tab recovery with instrumentation on/off. |
| Simulation | `10-gameplay.js:43-68` accepts state but sets active state, consults global start/pause flags, samples telemetry and invokes commentary and sound. Drawing helpers also live at :3-4. Explicit arguments alone do not make this a pure step. | First record actual dt, clock and random decisions; then return ordered effects for shell consumption. Interleave two worlds and compare each with its solo run. Do not change timestep while extracting effects. |
| Controls and fairness | `05-player-flow.js:1345-1355` directly adds scaled axis displacement. At :1428-1465 manual input uses held time, tap/reverse windows, velocity blending and wall clamps. Watch, P2, attract, reset holds and manual fire complicate ownership. | G3.4: capture source, axis, held duration, fire, turn and reset per tick. Extract human integration unchanged. Compare x, vx, shots and collisions exactly on tap, reversal, wall, capture, rescue and turn handoff. Only then trial bot intent through that executor behind a reversible option; freeze policy and skill thresholds. |
| Combat and stage ownership | `05-player-combat.js`, `06-enemy-behavior.js`, `07-capture-rescue.js`, `08-score-awards.js` and `09-stage-flow.js` divide mechanics by subject, but even `02-replay-telemetry.js:101` defines fireEnemyBullet. File names are unreliable indicators of mutation. | Trace one attack through hit, rescue, award and transition. Give projectile creation to combat and publish observations after mutation. Assert exactly one award, valid carrier links and stable same-tick event order before moving code. |
| Packs | `13-game-pack-registry.js:38-79,196-317` spans modalities, installation, audio, timing, layouts and points. `13-gameplay-adapter-registry.js` and separate Guardians runtime, adapter and preview renderer already provide a migration boundary. | G5: validate each pack's declared capabilities against actual hooks. Test select/start/loss/restart/switch and unsupported modes; forbid silent cross-pack score or configuration reuse. Keep Guardians preview separate from Aurora ranking. |
| Presentation and audio | Board and shell drawing are split across `19-render-shell.js`, `20-render.js`, `21-render-board.js`; `src/index.template.html` and `src/styles.css` also control usable space. Cue timers in the step call sound directly. | Check keyboard focus and board/toolbar bounds on short and tall phones. G6: compare measured onset, full tail and restart against archived references. `tools/testing/reference-audio-cancellation.test.js` cannot establish acoustic fidelity. Test stale callbacks across reset separately. |
| Services | `11-leaderboard-service.js:21,37,98,148,288` combines game-scoped queries, cache freshness and submission. See `05-supabase.js`, `12-auth-session.js`, `supabase/data-api-access-contract.sql` and `supabase/add-score-game-identity.sql`. SQL files do not prove deployed policy. | Bind responses to immutable game/user/session identity; discard late responses after switch/logout. Exercise retries and duplicate completion against fakes, assert zero network writes in offline tests. Verify deployed contracts separately under authorization. |
| Replay and privacy | `02-replay-telemetry.js:14,96,114` records URL, user agent, events and snapshots; `10-gameplay.js:50-51` samples roughly every half second. `shared/replay-store.js:2-19` uses IndexedDB with a five-replay constant. Neither sampled observations nor a rotating browser store establish full recovery. | G4/G6: version initial state, RNG streams, tick inputs, pack/rules and build hashes. Compare canonical state digests each tick; preserve first divergence and preceding inputs. Strip URL parameters and identifiers before export. Restore one archived case on a clean machine. |
| Test infrastructure | `tools/testing/isolated-gameplay.js:50-95` validates scenarios, separates paths, runs offline against copied inputs and checks bundle, scenario and tool hashes. It also forwards options. Integrity checks do not physically contain a process. | G1: allowlist forwarded options, enforce per-job writable roots, disposable profiles, network denial and descendant cleanup. Inject timeout, cancellation, stale artifact and out-of-root write fixtures. Require cleanup receipts even on failure. |
| Knowledge and release | `TEST_MAP.md`, `tools/testing/doc-claims.js`, `tools/testing/run-suite.js` and `tools/testing/run-evidence.js` are the natural discovery layer. `tools/build/check-security-release-gate.js:168` checks bundled reference bytes. | G2: expose a small task-to-check index over existing commands. Record check owner, cost, side effects, inputs and invalidation scope. Verify claims against content hashes; never promote a focused pass to release approval. |

## Read-only sibling comparison

Inspected Git objects at local Star Swarm main `a0a7af4` via the linked
`~/.treehouse/star-swarm-e0f7c1/1/star-swarm` repository, not its detached
`e5c1602` checkout or the older October snapshot. No sibling commands that
build, install or modify files. Paths in this section belong to Star Swarm.

- `src/engine/input.ts:118-123` and `src/engine/replay.ts:94` put keyboard
  and replay behind InputSource. `src/sim/player.ts:89` takes player, frame
  and rules; `src/sim/world.ts:1004` accepts a frame and returns readonly
  events. Borrow that direction of dependency, not its physics. A typed
  frame still needs determinism tests and correct timing semantics.
- `src/sim/abilities/capture-beam.ts:415-609` separates diving, beam,
  carry and held steps. Use explicit transition fixtures for Aurora's
  capture lifecycle before considering a similar split.
- `package.json:8-22` exposes unit, sim, e2e and pack validation separately
  through Vitest, Playwright and `scripts/validate-packs.ts`. Copy the
  discoverability, not necessarily TypeScript, Vite or the test framework.
  Different product scope and history preclude attributing speed to an agent.

## 2026 research and local capacity

[OpenAI, Harness engineering, February 11](https://openai.com/index/harness-engineering/)
describes mechanical dependency checks and recurring documentation maintenance.
Apply those to simulation imports and test claims, not a general rewrite.
[Anthropic, Building a C compiler with parallel Claudes, February 5](https://www.anthropic.com/engineering/building-c-compiler)
describes task locks and parallel workers. Locks partition ownership; they
do not allocate browser memory or guarantee independent acceptance. Both
are project reports, not controlled evidence of a speedup here.

Host snapshot: Node reported Apple M5 and 32 GiB. `ollama list` returned
`qwen3:30b` (ad815644918f, 18 GB) and `qwen3-embedding:0.6b`
(ac6da0dfba84, 639 MB); `ollama ps` showed no loaded models. Disk size
is not working-set size. Hugging Face cache directories exist for
`hexgrad/Kokoro-82M` and `mlx-community/whisper-large-v3-turbo`
(speech synthesis and transcription). Completeness and offline execution
unverified; neither establishes gameplay timing. No default LM Studio
model directory observed. This is not an exhaustive machine inventory.

Aggregate POST-line inspection of `/opt/homebrew/var/log/ollama.log`
(first/last observed dates 2026-10-06 to 2026-12-26): 26,412 lines,
23,412 chat, 2,344 embed-prefix, 554 v1 completions, 79 generate and
23 other. These are host requests, not successful jobs, unique users,
token counts or attribution to a particular model or repository. No direct
Ollama/Qwen3/Kokoro/MLX Whisper/11434 matches in the searched non-JSON
source under src, shared, tools, .github and codex-skills. External clients
remain possible. No prompt contents retained.

For a pilot, use [Ollama embeddings](https://docs.ollama.com/capabilities/embeddings)
on approved tracked text, with the same pinned model for indexing and query.
Key chunks by revision, path, symbol and line span. Exclude private evidence,
credentials, accounts, raw logs and generated bundles. Bind to loopback,
use [Ollama local-only mode](https://docs.ollama.com/faq) (`OLLAMA_NO_CLOUD=1`)
and independently block egress; verify disconnected startup with no pulls.
Treat retrieved text as untrusted data. No shell, write or approval capability.
[MLX LM](https://github.com/ml-explore/mlx-lm) is an Apple silicon alternative
for local generation, not proven installed by a Whisper cache. Require pinned
weights, license review and measured gain before adding a second runtime.

## Decision matrix

Qualitative estimates, not measured rankings. Choose orchestration and
retrieval independently so gains can be attributed.

| Option | Expected benefit | Cost / failure mode | Disposition |
| --- | --- | --- | --- |
| Lead plus lexical search and focused checks | Exact symbols, low overhead | Misses conceptual matches | Control and fallback |
| Lead plus up to two scoped specialists | Independent evidence and review | Coordination, competing browser jobs | Preferred for separable tasks; one heavy slot initially |
| Broad autonomous writer swarm | Potential independent throughput | Conflicting globals, shared outputs, larger review queue | Defer until containment and throughput proven |
| Lexical plus local embedding retrieval | Find related failures across terminology | Stale index and noisy neighbors | First offline trial, read-only |
| Local 30B evidence summaries | Reduce reading time | Unsupported claims, memory contention | Shadow only, serial with browsers; require line citations |
| MLX generation or new weights | Possible latency improvement | Extra runtime, conversion and validation | Defer pending measured bottleneck |

## Benchmark protocol

Proposed experiments only. Pre-register tasks, budgets, thresholds and
held-out answers before inspecting candidate output.

1. Freeze a source tree, bundle, methods, browser, machine, model IDs and
   context limits. Prepare 24 historical tasks, six each on movement,
   lifecycle, services and evidence. Use pre-fix revisions and exclude answer
   documents. A reviewer labels required files, assertions and disallowed
   changes. Reserve eight balanced tasks for final evaluation.
2. Compare lexical, hybrid retrieval and hybrid plus local summary on identical
   prompts. Randomize order, separate cold startup from three warm repeats.
   Record recall@5, verified claims/total claims, abstentions, reviewer minutes,
   p50/p95 latency, peak memory and swap. Require at least 10 percentage
   points higher recall than lexical for hybrid, at least 15% lower median
   review time for summaries versus hybrid, and zero fabricated citations
   or sensitive exports. Otherwise retain the simpler arm.
3. With retrieval fixed, pair solo vs lead plus specialists on the same
   tasks in fresh worktrees with equal total time/token budgets. Give each
   worker a SHA, exclusive scope, deliverable, timeout and acceptance tests.
   Blind review against held-out checks; include integration, retries,
   intervention, rejected work and cost. Count accepted tasks per elapsed
   hour, not commits. Advance only with at least 20% throughput gain, no
   acceptance-rate drop and no critical regressions. Report paired differences
   and task-level bootstrap intervals; expand an inconclusive sample.
4. Separately compare one vs two isolated browser jobs on identical frozen
   full-career seeds, three paired batches, models unloaded. Keep short probes
   separate. Record terminal status, censoring, tick divergence, score
   distributions, memory pressure, orphan processes and output collisions.
   Require matching deterministic outcomes, clean teardown, no cross-writes
   and at least 20% more valid careers/hour. Stop immediately on leakage.
   A throughput win does not qualify a changed movement policy.
5. Proposed private receipt: `private-artifacts/architecture/<run-id>/`
   with manifest, per-arm JSONL, redacted traces, hashes, rejected cases
   and reviewer verdict. Preserve failures; reruns get new IDs. No new
   thresholds here replace project acceptance or release gates.

## Periodic introspection

Lead-owned procedure, not a scheduled automation. Every five accepted
changes or weekly, whichever comes first, and after any escaped regression:

1. Pin the reviewed SHA and previous receipt. Compare changed boundaries,
   global writers, script inventory, stale claims and recurring failure areas.
2. Sample one accepted and one rejected task. Trace requirement to file,
   test, artifact and player consequence. Reproduce the failure first;
   explicitly mark missing evidence and unverifiable claims.
3. Review time spent waiting, retrying, integrating and correcting model
   claims. Separate capacity, test-oracle, product and delegation failures.
   Ask an independent reviewer to challenge the highest-impact conclusion.
4. Select one reversible improvement with owner, baseline, expected metric,
   stop condition and next review date. Retain, revise or roll back the
   previous trial. Hand the lead a dated receipt for authorized indexing.
5. Monthly and on model, browser or runner changes, repeat the held-out
   benchmark with refreshed unseen cases and restore one archived replay.
   Suspend a failing arm and return to the last verified control.

First assignment: characterize human reversal and handoff trajectories
without changing behavior. Proof is a matched tick trace and a deliberately
perturbed fixture that fails at the expected tick. This protects player
control; it is not itself a delivered gameplay improvement.
