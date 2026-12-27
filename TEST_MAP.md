# Development Test Map

This is the small entry point over Aurora's existing specialized harnesses.
It does not replace [release gates](TESTING_AND_RELEASE_GATES.md), fidelity
measurements, normal-life persona panels, or human acceptance.

## Start Here

| Command | Scope | Side effects and limitations |
| --- | --- | --- |
| `npm test` | Documentation/runner regressions, sanitized persona-export checks and seven existing release-contract fixture checks | Node built-ins plus POSIX process inspection for cleanup tests. No build, browser, accounts or deployment. Not full release acceptance. |
| `npm run test:docs` | Executable claims, work-history integrity/navigation and negative fixtures | Checks explicit facts and artifact contracts, not arbitrary prose truth or rendered readability. |
| `npm run test:sim` | Controlled clocks, audio cancellation, Rival HUD ownership, Expert body-veto/colliders, formation proof, offline/cleanup helpers and Aurora/Guardians controller parity | Watch/P2/test policy and action parity, not full careers, acoustic fidelity, human-physics equivalence or skill attainment. Guardians P2 remains unsupported. |
| `npm run test:browser -- --bundle /absolute/private/build` | Ten-second seeded offline harness smoke over a copied existing bundle | Requires repo-managed Chromium and a private build exposing the harness. No automatic rebuild. Public hosted bundles intentionally lack this API. |
| `npm run harness:check:release-contracts:ci` | Existing focused release-contract checks | Still available individually; included by `npm test`. |
| `npm run release:preflight:dev` | Full existing dev preflight | May rebuild and refresh tracked evidence. Lead-only; do not put it in parallel workers. It does not publish. |

Use the existing targeted `harness:check:*` commands when a change affects their
subsystem. The small simulation suite is intentionally not every simulation in
the repository. Browser prerequisites and macOS sandbox requirements remain in
`TESTING_AND_RELEASE_GATES.md`; do not substitute a different Playwright runtime.

`node tools/harness/check-guest-input-lifecycle.js FROZEN_BUNDLE NEW_OUTPUT`
checks natural guest keyboard launch, movement/fire/release, account focus, Settings recovery and
synthetic blur at desktop/narrow widths. External HTTP and WebSockets are blocked
before navigation. Offline account-field enabling is explicitly a DOM fixture,
not authentication evidence. Inaccessible controls are failed coverage, not passes.
It writes screenshots and a hash-bound receipt without rebuilding the input.

`node tools/harness/check-narrow-controls.js FROZEN_BUNDLE NEW_OUTPUT BASELINE_SUMMARY`
checks eight portrait/landscape/desktop sizes, unchanged board geometry, control
bounds/hit testing/Tab order, Pilot keyboard activation/close, return to movement
and fire, Help/Settings panel bounds, and mouse-clicked mute/pause/replay rail
buttons not keeping focus from gameplay Space, game-over Enter or replay Space. The baseline receipt comes from the
unmodified build; it is a geometry oracle, not an accessibility pass. Physical
touch, screen readers and real-device safe areas remain separate checks. The
shortest portrait cases are390/620/621x500; arbitrary smaller screens are not
qualified by this matrix.

`node tools/harness/check-reference-audio-lifecycle.js INSTRUMENTED_BUNDLE NEW_OUTPUT`
checks real decoded buffer identity and delayed ending cancellation on restart.
It requires a private fixture exposing `window.__qualityAudio`, never a public
runtime export. Unit regressions run without private audio files in `test:sim`.
Browser audio-node assertions do not establish speaker output or full-phrase fidelity.

`node tools/harness/measure-player-movement-contract.js NEW_OUTPUT_PARENT`
executes the frozen Expert policy, proposed inertial movement and actual colliders
for six mirrored/timestep counterexamples. A completed diagnostic is not a
qualified bot migration. `player-movement.test.js` separately checks the extracted
human calculation against the frozen3439042e oracle and real ownership adapter.

`node tools/harness/check-small-board-hud.js BUNDLE NEW_OUTPUT [BASELINE_SUMMARY]`
checks104 display fixtures and four return-to-Aurora paths across four viewports,
cabinet/simulated-fullscreen, six/seven-digit scores and applicable player modes.
Score/auth/lane values are injected display fixtures. Opening sprite bounds cover
one second, excluding glow, not later dives or physical-device safe areas.

`node tools/harness/check-recording-audio-tail.js BUNDLE NEW_OUTPUT [matrix|smoke] [candidate|baseline]`
checks bounded name-entry retention with actual decoded audio, source end and
native recording. The20-case matrix includes warm/cold decode, Enter, unattended,
restart, exit and Rival handoff. Baseline mode retains expected pre-fix behavior;
empty recordings fail. Controlled collision/rank fixtures are not natural careers,
speaker-output or full-phrase acceptance. Recording-tail and focused Watch keyboard
regressions are included in `test:sim` without private audio assets.

`node tools/harness/check-guardians-lifecycle-offline.js BUNDLE NEW_OUTPUT`
checks pointer/Tab/Enter/Space Watch activation, repeat/release equivalence,
controlled stage/mission completion, loss/respawn, terminal restart, game-owned
results and four return-layout fixtures. It blocks external traffic and audits
post-boot score writes. Forced transitions are not natural careers; Guardians
Rival, audio fidelity, physical devices and full-state replay are out of scope.

`node --test tools/testing/session-replay-config.test.js` exercises the actual
session parser and CLI overrides against a sanitized real Guardians export.
Explicit game/persona/Watch fields must survive; conflicts and unsupported Rival
ownership fail clearly. Unidentified legacy sessions default to Aurora. These
checks run in `test:sim`; they do not establish full-state or recorded-video replay.

`node tools/harness/check-guardians-semantic-prefix.js BUNDLE SESSION_JSON RECORD_EXPORT_JSON NEW_OUTPUT`
replays a real four-second Guardians Watch export using the production harness
parser. It compares16 quarter-second score/lives/stage checkpoints, game/mode
ownership and score-store isolation. The original record-export receipt is
required; matching these fields does not prove all state or full-career replay.

`node tools/harness/check-guardians-replay-offline.js BUNDLE NEW_OUTPUT [baseline|redraw-diagnostic]`
records a bounded native WebM in a disposable offline browser, audits the audio
clock, and then checks stored-video metadata, playback and return to controls.
Capture failure leaves dependent checks unqualified. Wrong metadata is a negative
fixture demonstrating trusted labels, not video-content verification. Run this
serially when diagnosing recorder health; do not substitute synthetic video.
The optional diagnostic supplies30Hz public-hook redraws without modifying the
audio graph; it is explicitly instrumented, not unmodified runtime acceptance.

`node tools/harness/measure-ending-audio.js BUNDLE NEW_OUTPUT [matrix|enter-tail]`
copies an existing private harness build and inserts a retained lexical fixture.
It measures real final-loss handlers, WebAudio start/end/stop, bus PCM and native
recording in offline disposable contexts. Controlled collisions and mocked score
rank are not natural-career or authentication evidence. The offline Python
`analyze-ending-audio.py RUN NEW_OUTPUT` requires NumPy, Pillow and ffmpeg; its
signal tests run separately from the Node suite. The archived method/asset hashes
and callback limitations must accompany any result. No runtime retuning is done.

`node tools/harness/check-natural-persona-lifecycle.js --repo REPO --bundle CLEAN_BUILD1257 --policy FROZEN_POLICY --out NEW_OUTPUT`
qualifies the private Expert experiment from natural Stage1 starts in Watch and
Rival. Twelve sequential cases compare quiet/repeat/DOM-held trajectories and
pre-intervention prefixes, with no injected deaths or stage jumps. It requires
the exact frozen bundle/policy hashes and24 private audio assets. Missing natural
handoff/intervention coverage fails acceptance;900-second active outcomes are
censored. Disposable contexts block external requests and writes before boot.
It reuses managed-child supervision and retains its observed-descendant limits.
Method regressions run in `test:sim`; full private runs are not public CI fixtures.
`--extended` uses a separately labeled1800-second budget and360-second worker
deadline to observe later natural handoffs; it never silently changes the900-second
score-panel budget. `--smoke` is12 seconds and always incomplete qualification.

On restricted macOS sessions, the process-cleanup regressions require approved
`ps` access. Inspection denial is an explicit test failure, not evidence that
processes were cleaned up. Windows skips these POSIX tests and the browser
supervisor refuses to launch; a green Windows fast run is not cleanup acceptance.

## Isolated Experiments

An existing scenario can be replayed without editing it:

```sh
npm run test:browser -- --bundle /absolute/private/build --scenario /absolute/scenario.json --persona expert --seed 91001
```

Optional `--out-base /absolute/evidence-parent` selects the parent; every run
still reserves a new unique directory. `--timeout-ms` defaults to 180000 and is
bounded at one hour. Browser-worker supervision currently supports macOS/Linux;
Windows fails explicitly before launching a worker. A timeout terminates the
worker and its observed descendants, including separately grouped browser
processes, refreshing discovery during shutdown and verifying termination.
Inspection/cleanup failures remain explicit failed receipts. Every timeout or
interruption also reports that unobserved detached descendants cannot be verified:
a benign worker can detach a child between snapshots and exit before discovery.
Receipts retain `cleanup.scope: observed-descendants`, its `status`
(`not-attempted`, `verified`, `incomplete`) and
`detachedDescendants: not-verifiable`. Verified means only the observed set;
timeout/interruption still fails. The 1,500ms budget bounds inspection/cleanup
attempts, not settlement if child close or inherited pipes never complete.
This supervises trusted workers, not OS containment.
The wrapper always disables video, enables deterministic
replay, and blocks requests outside its local server. It does not use an existing
signed-in browser. Use another approved harness for real-time/video/audio work.

The wrapper fingerprints every bundle file, copies the bundle and scenario,
checks copy/source hashes, runs `run-gameplay.js` against the copy, then checks
input and runner-method hashes again. Symlinks and overlapping input/output
roots are rejected. A mutation or unsuccessful child is a failed receipt, not a
repair or a pass. This detects observed changes; it is not an OS security sandbox
or a proof against transient change-and-restore by another process.

Receipts and logs live under `harness-artifacts/isolated-runs/`. Existing harness
`latest` files stay inside that run's private `results/` folder. Only the lead
promotes accepted evidence to canonical reference artifacts. Keep the source
bundle fixed while copying/running; separate worktrees alone do not isolate
browser ports, shared build directories or output paths.

Fast/docs/simulation receipts live under `harness-artifacts/test-runs/`, with
source identity, input hashes, elapsed times, exit/signal status and per-command
logs. They stop after the first failure. A killed parent may leave an unfinished
receipt with `ok: false`; never count it as completed. Test inputs must remain
unchanged for a passing receipt. CI retains these receipts without deploy rights.

Fast/docs also validate [work-history integrity](WORK_HISTORY.json): immutable
archive hashes/bytes/lines, indexed navigation, existing linked files and the
150-line active-packet limit. Negative fixtures exercise each failure class.
These document contracts supplement the twelve executable claims; they do not
validate every historical statement. Archive and current-packet inputs are
included in suite fingerprints so concurrent edits cannot yield a passing receipt.

## Executable Claims

These explicit, machine-readable documentation blocks are checked by
`npm run test:docs` and `npm test`. Command claims check declared command meaning,
not that the command's implementation is correct; behavioral tests supply that
separate evidence. Path claims resolve within the repository, including symlinks.
JSON pointers bind the documented values directly to maintained configuration.
Update a claim deliberately when its underlying contract changes. Historical
reports are not scanned as current-state claims.

```aurora-claims
[
  { "id": "default-fast-tests", "kind": "command", "name": "test", "equals": "node tools/testing/run-suite.js fast" },
  { "id": "docs-tests", "kind": "command", "name": "test:docs", "equals": "node tools/testing/run-suite.js docs" },
  { "id": "simulation-tests", "kind": "command", "name": "test:sim", "equals": "node tools/testing/run-suite.js simulation" },
  { "id": "isolated-browser-tests", "kind": "command", "name": "test:browser", "equals": "node tools/testing/isolated-gameplay.js" },
  { "id": "preflight-entry", "kind": "command", "name": "release:preflight:dev", "equals": "node tools/build/release-preflight-dev.js" },
  { "id": "release-gates-doc", "kind": "file", "file": "TESTING_AND_RELEASE_GATES.md" },
  { "id": "agent-workflow-doc", "kind": "file", "file": "AGENT_WORKFLOW.md" },
  { "id": "distribution-evidence-index", "kind": "file", "file": "reference-artifacts/analyses/persona-score-history/README.md" },
  { "id": "registered-game-count", "kind": "json-length", "file": "release-manifest.json", "pointer": "/applications", "equals": 2 },
  { "id": "aurora-game-identity", "kind": "json-value", "file": "release-manifest.json", "pointer": "/applications/0/gameKey", "equals": "aurora-galactica" },
  { "id": "guardians-preview-identity", "kind": "json-value", "file": "release-manifest.json", "pointer": "/applications/1/gameKey", "equals": "galaxy-guardians-preview" },
  { "id": "guardians-preview-posture", "kind": "json-value", "file": "release-manifest.json", "pointer": "/applications/1/launchPolicy", "equals": "production-preview-playable" }
]
```

Current registered applications: two, Aurora Galactica and Galaxy Guardians
preview. Shared player services and production availability do not make Guardians
a fully qualified v1 or establish Aurora's human/automated actuator equivalence.
