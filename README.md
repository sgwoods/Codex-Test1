# Aurora Galactica On Platinum

`Aurora Galactica` is the first shipped playable application on the `Platinum`
browser-arcade platform.

## Current Release Work

Production `1.4.2` shipped October 26, 2026 from accepted beta
`1.4.2-beta.5` (build `1218`, source `ea779a76`). The local candidate
[`1.4.3-beta.1`](RELEASE_NOTE_1.4.3_BETA_1.md) pairs Platinum feedback
delivery with the in-game build details introduced in development `1.4.2.1`.
See the [October 28 project plan](PROJECT_PLAN_2026-10-28.md),
[1.4.2 production release notes](RELEASE_NOTE_1.4.2_PRODUCTION.md),
[previous beta release notes](RELEASE_NOTE_1.4.2_BETA_5.md) and
[release readiness](RELEASE_READINESS_REVIEW.md) for scope and gates.
Each deployed lane's `build-info.json` is the authority for current identity.
See [release versioning](RELEASE_VERSIONING.md) for why the earlier development
`1.4.1.6` and beta `1.4.2-beta.5` shared build `1218` and source `ea779a76`.

![Platinum Hero](reference-artifacts/diagrams/platinum/platinum-hero.svg)

## What This Repo Contains

This repo is the engineering source of truth for:

- the `Platinum` platform
- the `Aurora Galactica` application
- the hosted documentation set
- the build, promote, publish, and verification scripts for the release lanes

Think about the product in two layers:

- `Platinum`
  - shared shell, hosted lanes, pack selection, shared services, release tooling, and first-class hosted documentation
- `Aurora Galactica`
  - gameplay rules, stage flow, scoring, capture and rescue, challenge behavior, and Aurora-specific content

## Repository Roles

Aurora currently uses two public GitHub repos, but they do not have the same
job:

- active source repo, issue tracker, planning docs, and engineering workflow:
  - `https://github.com/sgwoods/Codex-Test1`
- public release host and GitHub Pages deployment surface:
  - `https://github.com/sgwoods/Aurora-Galactica`

Use `sgwoods/Codex-Test1` for:

- active issues and bug triage
- planning, roadmap, and release workflow docs
- coding, testing, harnesses, and release scripts
- multi-machine development and release authority

Use `sgwoods/Aurora-Galactica` for:

- hosted `/dev`, `/beta`, and `/production`
- public-facing mirrored release assets
- the public landing surface for the live game

If you are looking for the active issue tracker, use:

- `https://github.com/sgwoods/Codex-Test1/issues`

## Live Lanes

- local `localhost`:
  - `http://127.0.0.1:8785/` preferred; use the URL printed by `npm run local:restart`
- hosted `/dev`:
  - `https://sgwoods.github.io/Aurora-Galactica/dev/`
- hosted `/beta`:
  - `https://sgwoods.github.io/Aurora-Galactica/beta/`
- hosted `/production`:
  - `https://sgwoods.github.io/Aurora-Galactica/`
- local log viewer: `npm run log-viewer` selects viewer mode on the shared server

## First-Class Hosted Documentation

The hosted documentation set should now move with the release lanes.

Currently verified hosted docs:

- project guide:
  - `https://sgwoods.github.io/Aurora-Galactica/dev/project-guide.html`
- release schedule spine:
  - `https://sgwoods.github.io/Aurora-Galactica/dev/project-guide.html#release-schedule-spine`
- multi-machine work allocation:
  - `https://sgwoods.github.io/Aurora-Galactica/dev/project-guide.html#multi-machine-allocation`
- white paper on hosted `/dev`:
  - `https://sgwoods.github.io/Aurora-Galactica/dev/white-paper.html`
- project overview deck on hosted `/dev`:
  - `https://sgwoods.github.io/Aurora-Galactica/dev/project-overview-slides.html`
- white paper on hosted `/production`:
  - `https://sgwoods.github.io/Aurora-Galactica/white-paper.html`
- project overview deck on hosted `/production`:
  - `https://sgwoods.github.io/Aurora-Galactica/project-overview-slides.html`
- Platinum guide:
  - `https://sgwoods.github.io/Aurora-Galactica/platinum-guide.html`
- player guide:
  - `https://sgwoods.github.io/Aurora-Galactica/player-guide.html`
- release dashboard:
  - `https://sgwoods.github.io/Aurora-Galactica/release-dashboard.html`

Equivalent docs should also exist on hosted `/dev` and hosted `/beta`.

## Canonical Source Docs

Start here for current work:

- [CURRENT_PROJECT_STATE.md](CURRENT_PROJECT_STATE.md)

Best top-level state and conformance-program overview:

- [PROJECT_STATE_AND_CONFORMANCE_PROGRAM.md](PROJECT_STATE_AND_CONFORMANCE_PROGRAM.md)
- [PROJECT_WIDE_WORKSTREAM_ALIGNMENT_2026-06-07.md](PROJECT_WIDE_WORKSTREAM_ALIGNMENT_2026-06-07.md)
- [RELEASE_SCHEDULE_AND_ISSUE_SPINE_2026-06-07.md](RELEASE_SCHEDULE_AND_ISSUE_SPINE_2026-06-07.md)

Process for measured long-cycle work and runtime keeper decisions:

- [LONG_CYCLE_KEEPER_PROCESS.md](LONG_CYCLE_KEEPER_PROCESS.md)

Best living white paper and project-area narrative:

- [WHITE_PAPER.md](WHITE_PAPER.md)
- [white-paper/README.md](white-paper/README.md)
- [white-paper/project-overview-slides.json](white-paper/project-overview-slides.json)
- [white-paper/CITATION_LEDGER.md](white-paper/CITATION_LEDGER.md)

Best platform overview:

- [PLATINUM.md](PLATINUM.md)
- [PLATINUM_ARCHITECTURE_OVERVIEW.md](PLATINUM_ARCHITECTURE_OVERVIEW.md)

Best application-boundary doc:

- [APPLICATIONS_ON_PLATINUM.md](APPLICATIONS_ON_PLATINUM.md)

Best repo technical map:

- [ARCHITECTURE.md](ARCHITECTURE.md)

Best release and testing gate doc:

- [TESTING_AND_RELEASE_GATES.md](TESTING_AND_RELEASE_GATES.md)
- [DEVELOPMENT_PRINCIPLES.md](DEVELOPMENT_PRINCIPLES.md)
- [CODE_REVIEW_MODEL.md](CODE_REVIEW_MODEL.md)
- [REVIEW_LEARNING_LEDGER.md](REVIEW_LEARNING_LEDGER.md)

Best conformance/resource economics doc:

- [CONFORMANCE_METRICS_OVERVIEW.md](CONFORMANCE_METRICS_OVERVIEW.md)
- [QUALITY_CONFORMANCE_MODEL.md](QUALITY_CONFORMANCE_MODEL.md)
- [CLASSIC_ARCADE_INGESTION_FRAMEWORK.md](CLASSIC_ARCADE_INGESTION_FRAMEWORK.md)
- [CONFORMANCE_ECONOMICS.md](CONFORMANCE_ECONOMICS.md)
- [RELEASE_CONFORMANCE_DASHBOARD.md](RELEASE_CONFORMANCE_DASHBOARD.md)

Release planning and readiness docs:

- [PLAN.md](PLAN.md)
- [PRODUCT_ROADMAP.md](PRODUCT_ROADMAP.md)
- [RELEASE_POLICY.md](RELEASE_POLICY.md)
- [RELEASE_READINESS_REVIEW.md](RELEASE_READINESS_REVIEW.md)
- [RELEASE_NOTE_1.4.1_PRODUCTION.md](RELEASE_NOTE_1.4.1_PRODUCTION.md)
- [RELEASE_NOTE_1.4.1_BETA_1.md](RELEASE_NOTE_1.4.1_BETA_1.md)
- [RELEASE_NOTE_1.4.0_PRODUCTION.md](RELEASE_NOTE_1.4.0_PRODUCTION.md)
- [RELEASE_NOTE_1.4.0_PRODUCTION_FOLLOW_THROUGH.md](RELEASE_NOTE_1.4.0_PRODUCTION_FOLLOW_THROUGH.md)
- [RELEASE_NOTE_1.4.0_BETA_1.md](RELEASE_NOTE_1.4.0_BETA_1.md)
- [RELEASE_NOTE_1.3.0_PRODUCTION_CONFORMANCE_REFRESH.md](RELEASE_NOTE_1.3.0_PRODUCTION_CONFORMANCE_REFRESH.md)
- [RELEASE_NOTE_1.3.0.1_HOSTED_DEV_REVIEW.md](RELEASE_NOTE_1.3.0.1_HOSTED_DEV_REVIEW.md)
- [release-dashboard.json](release-dashboard.json)
- [release-notes.json](release-notes.json)

Best repo-role clarification:

- [REPOSITORY_ROLE_MAP.md](REPOSITORY_ROLE_MAP.md)

Historical current-state snapshots that should not be used as live lane truth:

- [DEVELOPMENT_STATUS_UPDATE.md](DEVELOPMENT_STATUS_UPDATE.md)
- [RELEASE_STATE_MAP.md](RELEASE_STATE_MAP.md)
- [BETA_CANDIDATE_PLAN.md](BETA_CANDIDATE_PLAN.md)
- [BETA_TO_PRODUCTION_PLAN.md](BETA_TO_PRODUCTION_PLAN.md)
- [PATCH_1_2_4_PLAN.md](PATCH_1_2_4_PLAN.md)
- [QUALITY_RELEASE_SCORECARD.md](QUALITY_RELEASE_SCORECARD.md)
- [STRATEGIC_BETA_REVIEW.md](STRATEGIC_BETA_REVIEW.md)
- [RESTART_FROM_HERE.md](RESTART_FROM_HERE.md)
- [MACBOOK_CODEX_PROMPT.md](MACBOOK_CODEX_PROMPT.md)

## Current Release State

Current live release family:

- hosted `/dev`:
  - active `1.4.1.1` quality follow-through line; exact current build label is
    authoritative in hosted `build-info.json`
- hosted `/beta`:
  - accepted `1.4.1-beta.1` quality-review lane
- hosted `/production`:
  - live `1.4.1` public quality-release line

What that means:

- Aurora now ships as the first playable application on Platinum
- the `1.4.1` production quality release promotes the accepted Stage 3 keepers, sign-in repair,
  audio/theme clarity, public-safe audio balance, and stronger release gates
- hosted `/dev` remains the visible forward-review lane after the `1.4.1`
  production quality release
- Galaxy Guardians is now part of the beta review story as a playable preview
  with game-owned conformance and release identity
- hosted `/dev`, hosted `/beta`, and hosted `/production` are now explicit lanes
- the shell, picker, and shared docs are part of the product rather than just engineering scaffolding

Current go-forward focus:

- keep the `1.4.1` production quality release trustworthy after publication
- use hosted `/dev` and hosted `/beta` for the next coherent quality review
  rather than blurring production and review work together
- use [PROJECT_STATE_AND_CONFORMANCE_PROGRAM.md](PROJECT_STATE_AND_CONFORMANCE_PROGRAM.md)
  as the maintained overview of how Platinum, applications, ingestion,
  harnessing, conformance metrics, and resource economics fit together
- use [PROJECT_WIDE_WORKSTREAM_ALIGNMENT_2026-06-07.md](PROJECT_WIDE_WORKSTREAM_ALIGNMENT_2026-06-07.md)
  before choosing new work so Aurora challenge-stage runtime quality,
  Guardians v1, shared personas/Watch/Rival, ingestion grammar, and platform
  boundaries stay aligned
- use [CONFORMANCE_METRICS_OVERVIEW.md](CONFORMANCE_METRICS_OVERVIEW.md) for the
  current readable quality table while shaping the next post-`1.4.1`
  improvement bundle
- use the multi-machine bootstrap, release-authority workflow, and
  machine-allocation model: MacBook M4 for high-feedback gameplay/integration,
  iMac M1 for always-on separable ingestion, Guardians evidence, persona/watch,
  portability, and issue-hygiene work
- keep folding in the other machine's Galaxians-style second-game work and
  stronger harness/reference analysis
- prioritize the next measurable conformance lifts in audio/event feedback,
  alien/challenge-stage variation, level arc, visual artifact fidelity, and
  gameplay-scale stage choreography
- keep the platform/application boundary strong before deeper multi-game growth

## Run Locally

1. Build the current local candidate:

```bash
cd <repo-root>
npm run machine:ensure-browser
npm run build
npm run machine:audio:status
```

`machine:audio:status` verifies that local `localhost` review can actually read
the private Galaga reference clips used by the Aurora audio review lane, while
public-safe hosts still block those clips. If it reports a missing local private
store, point `AURORA_PRIVATE_REFERENCE_AUDIO_ROOT` at the machine-local
`reference-audio` directory and run:

```bash
npm run machine:audio:bootstrap
```

2. Start or replace the recorded local game server (foreground):

```bash
npm run local:restart
```

3. Open:

- `http://127.0.0.1:8785/` (use the exact URL printed at startup).

To inspect all registered projects or stop only the verified Aurora server:

```bash
npm run local:status
npm run local:stop
```

### Shared Localhost Agreement

Aurora owns ports **8780-8789**, with **8785** preferred, bound only to
`127.0.0.1`. A verified live-server replacement reuses its recorded port when possible, then tries 8785,
then the remaining ports in ascending order. When all are busy it reports
holding processes through `lsof`; unavailable process inspection is explicit.
It never reclaims foreign listeners. Legacy 800x servers without matching
`/whoami` identity are not stopped or migrated automatically.

The foreground command serves the existing `dist/dev` build; it does not build,
start the log viewer/dashboard, or publish. `local:resume` is a compatibility
alias for this safe restart. Ctrl-C cleans up only its own state. `/whoami`
reports project, port, PID, start identity, version (served short commit, falling
back to checkout), separate buildVersion, checkoutSHA and serving root (kept for root/build
verification).
Missing buildVersion is unknown. Dead/stale state does not give its port priority.
Every HTML response gets a favicon, a small project/port/version header and a
title that keeps the page's own title with ` - aurora :<port>` appended (runtime
title changes keep the suffix; no observer rewrites titles). Pages also receive
`window.AURORA_LOCAL_IDENTITY` (project, mode, port): Supabase is bypassed for a
saved harness seed only when the served mode is `harness`, never by port or seed
alone. The header hides on overlap with HUD, playfield or controls, in fullscreen,
or when a visible canvas has no known frame; title/favicon remain available.
Placement guards have unit coverage, not browser layout qualification. Files on
disk are unchanged.

`audio:lab`, `youtube:player-demo` and `log-viewer` select `lab`, `demo` and
`viewer` modes on the same singleton, including direct invocation of their
server files. They replace the verified current preview, never add a listener.
`local:restart`/`local:resume` select game mode; `--mode game|lab|demo|viewer`
is also available on the shared CLI. `/whoami` includes mode. Game metadata uses
the served build's versionLine (then version) for buildVersion, with buildDirty
and buildLabel separate from checkoutSHA.

Each mode has a narrow asset root. Viewer exposes only its three public assets
and contained harness-artifacts, not arbitrary absolute paths/private stores.
Viewer clip and issue POST actions require a same-origin action header; issue
creation still happens only on an explicit UI action. Artifact HTML receives
the same local identity injection. Repository/home/private roots are refused.
The in-game Open Viewer button explains this: run `npm run log-viewer`, then
open the URL it prints. Generated dashboards link to the default port 8785
(use the printed URL if startup fell back); the evidence-cycle dashboard is
opened under the `local:restart` URL. Tools that drive the preview discover its
port from the recorded state and verify it with `/whoami`. The demo opens its checked-in responsive embed page. The baseline lacks the
music lab index.html: lab mode needs restored assets or an explicit narrow
`--root`, and fails without stopping the current preview when absent. No new lab
UI or third-party playback certification is claimed.
Machine status/doctor use the recorded agreement identity;
another checkout's build is reported as a root mismatch. Machine bootstrap no
longer starts services automatically: after building, run `local:restart`
explicitly in another terminal and rerun status. Setup reports this next step
when readiness is incomplete, rather than launching or killing legacy servers.

Shared state is `~/.config/aurora/server.json` (mode 0600); registration is
`~/.config/local-ports.tsv`, with columns `name`, `first-last`, `default`,
`repo`; an existing header row (first field `name`) is kept as-is, otherwise
one is added.
Other rows/comments are retained and overlapping reservations warn. Status
probes every registered block for matching `/whoami`, reporting port/version
or an explicit unverified/non-answering status, without changing registration.

Replacement requires the recorded live PID and matching project/port/start
identity. An authenticated loopback POST requests graceful stop. Bounded
escalation reverifies identity then sends an authenticated self-stop request;
the server acknowledges and signals only its own PID. During graceful stop the
listener keeps answering `/whoami` and the authenticated stop endpoints while
in-flight responses drain (other requests get 503); it exits once they finish,
or after 5 seconds, so escalation reaches a stuck copy. SIGINT, SIGTERM and
SIGHUP use the same bounded shutdown. The parent never sends
termination signals. Non-answering or foreign processes are never signaled. The stop endpoint rejects
GET, missing credentials, browser-origin requests and non-loopback Host values.
Random credentials stay in the private state file, never `/whoami` or HTML.
A live recorded PID that does not answer with matching identity (for example a
reused PID after a crash) blocks startup: the error names the PID and port and
says to check `lsof -nP -p <pid>` and delete the recorded `server.json` if it is
not Aurora. Nothing is signalled. Project and registry directory locks serialize writers. A crashed lock is not
automatically stolen: inspect its owner before manually removing it.

For isolated checks, use `--config-dir /absolute/temporary/config` and
`--root /absolute/built/site` after the npm command's `--`. Do not point tests
at the real config. `npm run test:local-server` uses temporary config and real
loopback HTTP/child processes, never browsers. It needs 8780/8785/8789 free for
specific fixtures; existing listeners elsewhere in the block are left alone.
Preflight fails before fixtures if those ports are occupied; it never stops
the current owner. The dedicated Localhost agreement PR workflow runs this
suite on an isolated CI runner, separate from the general fast suite.
The all-busy case uses a bind simulation and never touches the known unrelated
PHP listener on 8787. No real user-config approval is implied by test success.
Static serving denies traversal, dot paths and symlinks escaping the serving
root. The build tree is trusted local input, not a concurrently hostile
filesystem; no OS-level sandbox is claimed. Port status is identity discovery,
not proof of ownership against a malicious same-user process.
Non-HTML assets stream with Content-Length; HEAD does not read their bodies.
HTML is read for local identity injection. HTTP Range seeking remains unsupported.
`npm run local:dashboard` serves only the developer conformance dashboard, its refresh data and `/RELEASE_CONFORMANCE_DASHBOARD.md` at the printed URL. It replaces the game preview, so its Game link works again after `npm run local:restart`; Release opens the hosted release dashboard. Repository artifact links stay refused (403) because the repository root is never served.

Preview commands refuse to replace or stop a live harness-mode owner.
Browser and bind hosts are fixed to 127.0.0.1 regardless of environment overrides.

Browser harness listeners also use the shared Aurora state and port block.
They refuse to replace an active human preview: stop it explicitly before a
socket-backed harness run. Concurrent harnesses wait up to five seconds for the
exclusive lease, then fail clearly without terminating the owner. Run these jobs
sequentially; offline tests can still run in parallel. Tools that compare a
baseline and current build capture them one after another in the same process.
Closing the harness server
releases its owned state. A confirmed dead owner's state can be replaced, but a
non-answering live owner is never stopped or overwritten.

`npm run test:harness-server` exercises the adapter and its callers. Set
`AURORA_HARNESS_REAL_FIXTURE=1` to include the live fixture when no human preview
owns the lease. CI runs that fixture and the viewer-origin check sequentially.
Local HTML identity decoration leaves source files unchanged, but HTTP HTML bytes
differ from the packaged files. Browser/CSP and media acceptance must be checked
explicitly; a source hash alone is not proof of equivalent served behavior.

Automated browser harnesses use Playwright-managed Chromium, not the user's
installed Google Chrome. In Codex Desktop on macOS, run browser-backed harnesses
with escalated sandbox permissions so Chromium can register its macOS Mach port
without triggering crash dialogs.

## Release Ladder

The expected release ladder is:

1. local `localhost`
2. hosted `/dev`
3. hosted `/beta`
4. hosted `/production`

The intention is:

- local `localhost` for active engineering
- hosted `/dev` for integrated hosted review
- hosted `/beta` for release-candidate validation
- hosted `/production` for the public stable promise

## Release Discipline

For every meaningful `x.y` release, we now want a full documentation pass to be
part of the real gate between hosted `/beta` and hosted `/production`.

That means refreshing:

- release notes
- release dashboard
- README and planning docs
- platform and application docs
- testing and release-gate docs
- hosted project, Platinum, and player guides

The publish preflight also enforces a documentation visibility gate. Major
curated conformance artifact families under `reference-artifacts/analyses/`
must be referenced by the generated user-visible docs, dashboard data, or public
project page before a lane can publish. The intended rhythm is:

1. generate or promote evidence
2. update the maintained catalog/dashboard/source doc that explains it
3. run `npm run build`
4. let `npm run publish:check:dev`, `npm run publish:check:beta`, or
   `npm run publish:check:production` verify that the explanation is visible

See:

- [TESTING_AND_RELEASE_GATES.md](TESTING_AND_RELEASE_GATES.md)
- [RELEASE_POLICY.md](RELEASE_POLICY.md)

## Related Visuals

![Platinum Platform Stack](reference-artifacts/diagrams/platinum/platinum-platform-stack.svg)

![Platinum vs Game Packs](reference-artifacts/diagrams/platinum/platinum-pack-separation.svg)

![Aurora Pack Card](reference-artifacts/diagrams/platinum/aurora-pack-card.svg)

![Galaxy Guardians Pack Card](reference-artifacts/diagrams/platinum/galaxy-guardians-pack-card.svg)
