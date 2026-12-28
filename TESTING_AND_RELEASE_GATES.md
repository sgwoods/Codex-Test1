# Testing And Release Gates

This document describes the expected release discipline for `Platinum` and the
applications it hosts.

For focused engineering checks, start with [TEST_MAP.md](TEST_MAP.md): `npm test`,
`npm run test:docs`, `npm run test:sim`, and the explicit-bundle isolated browser
runner. These are development checks; the release requirements below still apply.

The rule is simple:

- automate the gate whenever we reasonably can
- use manual review for feel and presentation only where automation is weak

## Machine And Authority Gate

Aurora now assumes:

- `main` is the only integration branch
- one machine holds release authority at a time
- hosted `/beta` and hosted `/production` may only be published from that
  authority machine

The practical startup and readiness commands are now:

- `npm run machine:bootstrap`
- `npm run machine:ensure-browser`
- `npm run machine:doctor`
- `npm run machine:status`
- `npm run release:show-authority`

This means machine readiness and release authority are now part of release
discipline, not just local convention.

Browser-backed gates use Playwright-managed Chromium. They must not launch the
user's installed Google Chrome by default. In Codex Desktop on macOS, run these
browser-backed commands with escalated sandbox permissions; the harness launcher
will refuse sandboxed browser starts to avoid macOS Chromium/Chrome SIGABRT
crash dialogs.

### Repo Browser Runtime Rule

Project browser checks must use the repo harness launcher:

- `npm run machine:ensure-browser`
- `tools/harness/browser-launch.js`
- npm harness scripts that depend on local `playwright-core`

Do not use Codex's bundled Node/Playwright runtime directly for project release
checks. That runtime can have a different expected browser cache and fail with
missing `chromium_headless_shell-*` paths even when the repo-managed Chromium is
correctly installed.

Hosted public lanes also intentionally do not expose private gameplay harness
APIs. Use the hosted DOM account smoke for sign-in field reachability:

- `npm run harness:check:live-account-input:dev`
- `npm run harness:check:live-account-input:beta`
- `npm run harness:check:live-account-input:production`

After each hosted lane publish, run the matching hosted smoke against the live
URL:

- `npm run harness:check:hosted-smoke:dev`
- `npm run harness:check:hosted-smoke:beta`
- `npm run harness:check:hosted-smoke:production`

The publish scripts invoke these automatically after hosted build verification:

- `npm run publish:dev`
- `npm run publish:beta`
- `npm run publish:production`

This check opens the live hosted URL in the repo-managed browser, verifies
lane/build identity, confirms pilot sign-in fields are visible and fillable,
checks Settings/theme/audio defaults and public-safe private-audio blocking,
starts a short player-like session, and records a small JSON report plus
screenshot under `harness-artifacts/hosted-lane-smoke/`.

Keep the older `harness:check:live-input:*` checks for lanes/artifacts where the
gameplay harness is intentionally present.

Before a hosted `/dev` publish, use the dry release-preflight wrapper:

- `npm run release:preflight:dev`

This command does not deploy. It checks whether the code-review packet and
release conformance/documentation artifacts are current, refreshes the stale
piece only when needed, stops for a commit if refresh output changed tracked
files, then performs a clean rebuild and `publish:check:dev`. It exists to catch
the common freshness/build blockers before `npm run publish:dev` reaches the
hosted push step.

## Bug-Fix Discipline

We should not address a bug without also deciding how the fix is protected in
the appropriate staging harness.

Default rule:

1. identify the bug family:
   - platform
   - application
   - boundary
   - release / pipeline
2. add or update a targeted automated check when the behavior is stable enough
   to measure
3. if automation is not yet practical, record the manual gate explicitly and
   leave a clear follow-up path toward automation

This is how we stay agile without relying on memory-only fixes.

See also:

- [DEVELOPMENT_PRINCIPLES.md](DEVELOPMENT_PRINCIPLES.md)

## Lane Model

The expected lane model is:

1. local `localhost`
- active engineering lane
- source of the current local candidate

2. hosted `/dev`
- shared integration preview
- hosted mirror of the current stable local candidate
- should only be replaced when the new candidate is intentionally better than
  the currently published hosted `/dev`

3. hosted `/beta`
- reviewed release-candidate lane
- should be more disciplined than hosted `/dev`

4. hosted `/production`
- official public promise
- should only move from an approved hosted `/beta` candidate

See also:

- [MULTI_MACHINE_WORKFLOW.md](MULTI_MACHINE_WORKFLOW.md)
- [release-authority.json](release-authority.json)

## Release Scope Model

We now need to think about release work in three scopes, not one:

1. `platform candidate`
- shared Platinum shell, services, pack contract, tooling, and publish logic
- should be able to move with platform-owned tests plus hosted-game boot/smoke
  containment

2. `application candidate`
- one game's rules, assets, conformance evidence, and release notes
- should be able to move with game-owned tests plus boundary checks, without
  forcing unrelated game behavior to churn

3. `integrated bundle candidate`
- the specific overall combination promoted to hosted `/dev`, hosted `/beta`,
  or hosted `/production`
- should record which platform version and application versions are inside the
  bundle

Current public hosting still ships an integrated bundle on each lane.

The discipline should still preserve these scopes independently so future
release paths do not require a full-platform move every time one game changes.

## Documentation Gate For Major `x.y` Releases

For every meaningful `x.y` release, we should complete a full documentation pass
between hosted `/beta` and hosted `/production`.

That pass should refresh:

- `release-notes.json`
- `release-dashboard.json`
- detailed release note for the candidate family
- `README.md`
- `PLAN.md`
- `PRODUCT_ROADMAP.md`
- `PROJECT_STATE_AND_CONFORMANCE_PROGRAM.md`
- `CONFORMANCE_METRICS_OVERVIEW.md`
- `RELEASE_CONFORMANCE_DASHBOARD.md`
- `CONFORMANCE_ECONOMICS.md`
- `RELEASE_POLICY.md`
- `RELEASE_READINESS_REVIEW.md`
- `ARCHITECTURE.md`
- `PLATINUM.md`
- `APPLICATIONS_ON_PLATINUM.md`
- this testing and release gate document
- hosted `project-guide.html`
- hosted `platinum-guide.html`
- hosted `player-guide.html`

This was not enforced strongly enough before `1.2.0` reached hosted
`/production`.

From now on, it should be treated as part of the release contract.

## Release Conformance Documentation Freshness

Release-facing conformance surfaces now have a stricter rule:

- if hosted docs or dashboards claim a current conformance read, the underlying
  release-owned analysis artifacts must be intentionally refreshed as part of
  release prep
- specifically:
  - `reference-artifacts/analyses/conformance-economics/latest.json`
  - `reference-artifacts/analyses/release-conformance-dashboard/latest.json`
  - `reference-artifacts/analyses/application-artifact-conformance/latest.json`

The practical refresh path is:

- `npm run harness:refresh:release-conformance-docs`
- `npm run build`

Then commit the refreshed artifacts before any serious `/dev`, `/beta`, or
`/production` publish attempt.

The publish preflight and documentation-freshness checks should now fail if
those release-owned conformance artifacts are obviously stale against the
current release-prep head.

## Hosted Pages Workflow Self-Heal

The hosted Aurora Pages repo currently runs in GitHub Pages `workflow` mode
rather than direct branch-serving mode.

That means a lane publish can be correct in the hosted repo itself while the
live `sgwoods.github.io` lane stays stale if GitHub misses the expected
`Deploy Pages` workflow trigger.

The release-authority verification path now treats that as a recoverable host
issue instead of only as a generic timeout:

- `node tools/build/verify-live-lane.js --lane dev`
- `node tools/build/verify-live-lane.js --lane beta`
- `node tools/build/verify-live-lane.js --lane production`

If live lane build info does not match the expected local artifact, the
verifier now checks whether:

- the hosted repo's raw lane build-info already matches the expected artifact
- the Pages site is configured with `build_type: workflow`
- a `Deploy Pages` run exists for the current hosted repo head

If the repo is already correct but no current Pages deploy run exists, the
verifier dispatches `Deploy Pages` automatically and keeps polling the live
site.

This should reduce manual release-authority rescue work when a publish push
lands in `sgwoods/Aurora-Galactica` but GitHub Pages does not start the deploy
workflow on its own.

## Release Pipeline Friction Log

The `1.4.1` beta path exposed several process issues that should be smoothed
before the next production move:

- public hosted lanes intentionally strip gameplay harness APIs, so hosted
  account/sign-in checks need DOM-only probes rather than private harness probes
- release evidence generation can make the next publish preflight look stale;
  refresh release conformance docs before the final publish check, then commit
  that evidence once
- beta security review should run after `promote:beta`, and production security
  review should run last when preparing production-facing documentation
- GitHub Pages deploy latency is recoverable, but it still lengthens lane
  movement; keep verifier self-heal, and prefer a single release-preflight
  command once the current process stabilizes
- evidence-only commits should be treated deliberately: publish them to hosted
  lanes when docs/dashboards need to be visible, but do not confuse them with
  gameplay/runtime keepers

Recommended simplification backlog:

- add one patch-release preflight bundle that sequences machine readiness,
  browser readiness, conformance refresh, security review, code review, build,
  and lane publish checks in the current best order
- keep live DOM smoke, local gameplay harness smoke, and public artifact-boundary
  checks as separate named gates
- make the final dev -> beta -> production handoff print the exact artifact SHA,
  version label, evidence commit, and remaining manual gates before each publish

## Front-Door Copy Gate

Startup, initiation, and wait-mode copy is part of the release surface.

For any candidate where front-door copy changes, we should verify:

- platform-owned shell copy still appears on the front door
- stale release placeholders are gone
- application-owned identity copy still appears correctly
- platform splash copy remains aligned with the current Platinum docs

The current automated front-door copy gate is:

- `node tools/harness/check-front-door-copy-surface.js`

## Harness Classification

To keep development fluid while still protecting release quality, harnesses
should be thought of in three buckets:

1. `platform`
- protects `Platinum` shell behavior
- protects hosted lane surfaces and release framing
- should not require deep application gameplay validation unless the platform
  change could affect gameplay hosting

Typical examples:
- `node tools/harness/check-popup-surfaces.js`
- `node tools/harness/check-framed-popout-bounds.js`
- `node tools/harness/check-dock-button-actions.js`
- `node tools/harness/check-front-door-copy-surface.js`
- `node tools/harness/check-platinum-pack-boot.js`

2. `application`
- protects game-specific rules and progression
- should stay contained to the application layer whenever possible

Typical examples:
- `node tools/harness/check-dual-final-life-survivor.js`
- `node tools/harness/check-challenge-bonus-stage-numbering.js`
- `node tools/harness/check-extra-ship-awards.js`
- `node tools/harness/check-late-run-ship-loss-soak.js`

3. `boundary`
- protects the seam between platform and applications
- answers:
  - did a game change leak into platform behavior?
  - did a platform change alter game behavior unintentionally?
- future fidelity/trueness work should deepen game-owned state and cue models
  without moving game-specific rules, audiovisual mapping, or reference logic
  into `Platinum`

Typical examples:
- `node tools/harness/check-platinum-pack-boot.js`
- `node tools/harness/check-game-picker-shell.js`
- `node tools/harness/check-front-door-copy-surface.js`

The release process should prefer running the smallest relevant set of checks
that covers the actual risk, rather than running every check for every change.

Harness work should also follow the project reference program:

- bug fixes should gain coverage in the right harness family
- fidelity changes should use measured reference artifacts where possible
- when committed reference artifacts can settle a question, prefer that over
  human-only evaluation
- platform/application seam changes should prove that the boundary still holds

For long-cycle fidelity work, use
[LONG_CYCLE_KEEPER_PROCESS.md](LONG_CYCLE_KEEPER_PROCESS.md) to decide whether
a measured candidate is only a measurement win or is ready to become a
player-facing runtime keeper. Documentation/evidence-only improvements can move
hosted `/dev`, but they should not justify hosted `/beta` by themselves.

## Galaxy first-class parity

`Galaxy Guardians` now has enough harness surface that we should treat it as a
first-class parity program, not only as a preview experiment.

That means every serious Galaxy review should preserve all three layers:

1. ingestion and scored evidence
- `npm run harness:check:galaxian-reference-profile`
- `npm run harness:check:galaxy-guardians-reference-conformance`
- `npm run harness:check:galaxy-guardians-playtest-conformance-review`

2. gameplay/runtime completeness
- `npm run harness:check:galaxy-guardians-runtime-slice`
- `npm run harness:check:galaxy-guardians-score-progression`
- `npm run harness:check:galaxy-guardians-threat-scoring`
- `npm run harness:check:galaxy-guardians-playable-preview`
- `npm run harness:check:galaxy-guardians-long-surface-conformance`

3. audiovisual and boundary review
- `npm run harness:check:galaxy-guardians-visual-readability`
- `npm run harness:check:galaxy-guardians-audio-character`
- `npm run harness:check:gameplay-adapter-boundaries`
- `npm run harness:check:platinum-pack-boot`

The standing aggregate process gate is:

- `npm run harness:check:galaxy-guardians-first-class-conformance`

That gate is intentionally broader than one gameplay check. It verifies that
the Galaxy evidence stack, core docs, and harness family remain in sync with
the maintained plan in
[GALAXY_GUARDIANS_FIRST_CLASS_CONFORMANCE_PLAN.md](GALAXY_GUARDIANS_FIRST_CLASS_CONFORMANCE_PLAN.md).

## Ingestion And Conformance Rule

For new-game work, the first serious gate should be game-owned reference
evidence, not platform improvisation.

Ingestion is now a formal subsystem of the conformance project. It should be
treated as the evidence-producing phase that makes later gameplay, harness, and
release claims possible.

Default direction:

- ingest user gameplay videos and other primary source artifacts into
  game-owned manifests
- extract contact sheets, waveforms, timing windows, motion traces, and other
  conformance evidence from those sources
- preserve manuals, flyers, or descriptive rule artifacts where they help
  explain mechanics the footage alone does not settle cleanly
- keep the resulting analysis and conformance package tied to the owning game,
  not buried only in Platinum-specific release logic
- use Platinum as the host contract and tooling surface for launch, not as a
  substitute for game-owned reference truth
- treat human observation as fallback confirmation when the evidence package
  still cannot encode the question, not as the default baseline

For a new game, the first playable slice should cite:

- source manifest
- selected reference windows
- event log or semantic profile
- initial conformance targets
- candidate harness plan
- explicit confidence and known gaps

If a release candidate includes a new or materially changed game behavior, its
release notes and dashboard should identify which ingestion package or
correspondence artifact grounds the claim.

For Galaxy specifically, first-class application review should also preserve:

- a playtest-weighted review that can remain stricter than the evidence score
- game-owned score/progression/result contracts
- browser/manual review notes for sound, motion feel, and sprite readability

## Dashboard And Ingestion Release Boundary

The shipped Platinum platform should include the read-only conformance dashboard
as a release surface.

That means each `/dev`, `/beta`, and `/production` lane should carry:

- `conformance-dashboard.html`
- `conformance-dashboard-data.json`
- `assets/conformance-dashboard.html`
- `assets/conformance-dashboard-data.json`
- a release-dashboard link to the conformance dashboard
- a settings/configuration-panel launcher that opens the bundled read-only
  dashboard for the active lane

The release dashboard may link to the `assets/` copy, but the top-level
dashboard files must also be published because the game settings/configuration
launcher opens `conformance-dashboard.html` beside the active game lane.

The dashboard is platform-owned presentation of release evidence. It is allowed
to summarize application-owned game conformance, ingestion state, confidence,
measurement debt, and compute/resource spend.

The ingestion framework itself remains engineering-owned unless we explicitly
promote a separate Root-gated or public evidence browser. Raw source media,
reference extraction workspaces, candidate clips, unreviewed traces, and
in-progress annotation notebooks should not automatically become player-facing
Platinum assets just because the dashboard summarizes them.

This gives us the right separation:

- Platinum publishes the release evidence surface.
- Aurora or another game owns its reference truth, metric definitions, and
  ingestion artifacts.
- The integrated release bundle records enough conformance and ingestion
  summary data to explain the release without exposing the whole engineering
  workspace.

## Supabase Data API Access Gate

Platinum's auth, profile, and leaderboard paths use Supabase through the Data
API. The maintained access contract is:

- [SUPABASE_DATA_API_ACCESS.md](SUPABASE_DATA_API_ACCESS.md)
- [supabase/data-api-access-contract.sql](supabase/data-api-access-contract.sql)

This is now a release-hardening gate because Supabase public-schema tables need
explicit grants for new projects beginning May 30, 2026 and for existing
projects by October 30, 2026.

The source-level gate is:

- `npm run harness:check:supabase-data-api-contract`

The publish preflight runs this check. If runtime code adds a new
`supabase.from('table')` surface, the release path should fail until that table
has an explicit Data API contract, RLS posture, and policy explanation. This is
especially important for upcoming top-10 YouTube posting, replay metadata, and
expanded pilot-record features.

## Gate Profiles By Change Type

We want:

- fast iteration on `main`
- meaningful integration confidence on hosted `/dev`
- disciplined promotion into hosted `/beta`
- cautious promotion into hosted `/production`

The way to do that is to choose a gate profile based on the type of change.

### Profile A: Application-only change

Use this when the change is primarily inside a hosted game such as `Aurora`
and should not alter `Platinum` platform behavior.

Examples:
- scoring changes
- life and death rules
- stage sequencing
- capture/carry gameplay fixes
- enemy behavior tuning

Required:
- targeted application harnesses for the changed behavior
- one adjacent regression check for the same gameplay family
- at least one boundary check proving the application change did not leak into
  the platform
- for fidelity work, prefer expanding application-owned state/cue granularity
  instead of adding platform-owned exceptions for one game

Typical boundary checks:
- `node tools/harness/check-platinum-pack-boot.js`
- `node tools/harness/check-game-picker-shell.js`

### Profile B: Platform-only change

Use this when the change is primarily in `Platinum` hosting behavior and should
not alter application gameplay rules.

Examples:
- shell layout
- popup framework
- dock behavior
- front-door platform surfaces
- hosted docs and lane surfaces

Required:
- platform harnesses for the changed area
- one quick application smoke or boot check proving the platform still hosts
  games correctly

Typical application containment checks:
- `node tools/harness/check-platinum-pack-boot.js`
- `node tools/harness/check-new-game-reset.js`
- `node tools/harness/check-galaxy-guardians-0-1-candidate.js` when the changed
  surface touches the `Galaxy Guardians` dev-preview identity, runtime events,
  cue IDs, scoring, or preview/public boundary.
- `node tools/harness/check-galaxy-guardians-audio-character.js` when the
  changed surface touches Guardians cue definitions, audio theme identity,
  runtime cue IDs, or role-specific hit/loss/game-over sound behavior.
- `node tools/harness/check-galaxy-guardians-reference-conformance.js` when the
  changed surface touches Guardians reference evidence, 0.1 metric scoring,
  promoted Galaxian event coverage, or beta-preview readiness language.
- `node tools/harness/check-galaxy-guardians-formation-entry.js` when the changed
  surface touches Guardians stage start, rack-entry, rack-settle, or first-dive
  timing.

Quality/conformance reporting:

- `npm run harness:score:quality-conformance` is the current Aurora numeric
  roll-up gate.
- The readable current table and next-gap interpretation live in
  [CONFORMANCE_METRIC_OVERVIEW.md](CONFORMANCE_METRIC_OVERVIEW.md).
- When this roll-up changes materially, update
  [QUALITY_RELEASE_SCORECARD.md](QUALITY_RELEASE_SCORECARD.md) and keep the
  generated artifact under `reference-artifacts/analyses/quality-conformance/`.
- `node tools/harness/check-galaxy-guardians-visual-readability.js` when the
  changed surface touches Guardians sprites, role palettes, preview rendering,
  hit feedback, or gameplay-scale visual identity.

### Profile C: Boundary change

Use this when the change explicitly crosses between platform and application
responsibility.

Examples:
- startup / wait-mode copy ownership
- game picker launch / preview behavior
- pack contracts
- shell surfaces that combine platform and app-owned data

Required:
- at least one platform check
- at least one application check
- one or more explicit boundary checks

This is the highest-leakage-risk category and should be treated accordingly.

### Profile D: Release / pipeline change

Use this when the change affects build, publish, release metadata, hosted docs,
or lane verification rather than gameplay or shell behavior directly.

Examples:
- publish tooling
- production metadata rewrite
- asset copy policy
- documentation gate enforcement
- runtime-loaded media under `assets/`
- top-level public project page sync freshness

Required:
- publish preflight
- live lane verification
- asset and metadata validation
- docs presence checks where relevant

For this profile, asset validation should include runtime-loaded files, not
just shell-visible images. If a lane uses files under `assets/` at runtime,
publish and verify should treat those files as part of the release contract.

For production, the release contract also includes the top-level
`sgwoods/public` Aurora project page. A production release is not complete if
the public page still shows stale release/build/focus content after the publish
and sync steps.

If public sync must be rerun after production is already live, it should run
from current clean `main` and a current tokenized public template, while also
proving that local `dist/production` still matches the live production lane
exactly. That keeps the public page current without silently inventing a new
"production" build that has not actually been released.

This profile should not automatically pull in deep gameplay suites unless the
change also affects gameplay delivery.

## Lane-Specific Rigor

Use the lane purpose to decide how rigorous the gate set must be.

### Local `localhost`

- targeted checks only
- adjacent regression check
- manual inspection where needed

### Hosted `/dev`

- enough confidence to justify replacing the current live hosted `/dev`
- targeted checks for changed areas
- at least one boundary or containment check
- live verify after publish
- manual comparison against the current published hosted `/dev`

### Hosted `/beta`

- stronger gate set than hosted `/dev`
- candidate should be intentionally assembled and stable
- live verify after publish
- review of release-facing deltas
- docs refresh where required for the release family

### Hosted `/production`

- approved hosted `/beta` only
- full production preflight
- live verify
- top-level public project page sync and verify

## Required Automated Gates

### Local `localhost`

Before promotion from local `localhost` into hosted `/dev` or hosted `/beta`,
we expect:

- `npm run build`
- `node tools/build/check-publish-ready.js --lane dev`
- core gameplay and shell harnesses relevant to the candidate

Typical current examples include:

- `node tools/harness/check-input-mapping.js`
- `node tools/harness/check-new-game-reset.js`
- `node tools/harness/check-capture-lifecycle.js`
- `node tools/harness/check-challenge-motion-profile.js`
- `node tools/harness/check-remote-score-submit.js`
- `node tools/harness/check-pilot-records-panel.js`
- `node tools/harness/check-feedback-submit-path.js`
- `node tools/harness/check-platinum-pack-boot.js`
- `node tools/harness/check-game-picker-shell.js`
- `node tools/harness/check-popup-surfaces.js`
- `node tools/harness/check-framed-popout-bounds.js`
- `node tools/harness/check-dock-button-actions.js`
- `node tools/harness/check-persona-repeatability.js`
- `npm run harness:check:persona-performance-distribution` when persona
  distribution evidence is part of the release story
- `node tools/harness/check-front-door-copy-surface.js`
- `node tools/harness/check-runtime-loop-crash-capture.js`
- `node tools/harness/check-late-run-ship-loss-soak.js` for any candidate touching player lifecycle, scoring, or other late-run gameplay transitions

Selection rule:

- choose the smallest harness set that matches the active gate profile
- avoid dragging platform-wide or gameplay-wide suites into every change unless
  the change actually crosses those boundaries

### Hosted `/dev`

Hosted `/dev` exists to catch "worked locally but not when hosted" problems.

Before promoting a candidate from hosted `/dev` to hosted `/beta`, we should
have:

- a clean local `check-publish-ready --lane dev`
- hosted `/dev` publish success
- hosted `/dev` label verification
- a short hosted `/dev` review for visual and feel checks

Hosted `/dev` is the preferred place to catch:

- local-versus-hosted differences
- platform/application boundary drift
- shell or copy regressions that are awkward to judge from local-only runs
- missing runtime-loaded assets that do not show up until the hosted lane is
  exercised

### Hosted `/beta`

Hosted `/beta` is the real production gate.

Before moving hosted `/beta` to hosted `/production`, we expect:

- `node tools/build/check-publish-ready.js --lane beta`
- a completed review cycle:
  - `npm run review:cycle`
  - `npm run review:dispositions:check`
- every architecture/code-review issue addressed or explicitly dismissed in
  `review-dispositions.json`, with rationale and evidence
- hosted `/beta` publish success
- hosted `/beta` live label verification
- hosted `/beta` live-input verification when input or gameplay start behavior could be affected
- targeted soak coverage for any open freeze or long-session stability risk
- for the current late-run freeze family, that means:
  - `node tools/harness/check-late-run-ship-loss-soak.js`
- completed documentation refresh for any meaningful `x.y` release

Hosted `/beta` should be strict by risk, not strict by volume:

- application-only candidates should primarily run application and boundary
  gates
- platform-only candidates should primarily run platform and boundary gates
- boundary candidates should run both
- release/pipeline candidates should emphasize publish and lane verification

### Hosted `/production`

Hosted `/production` should move only from an approved hosted `/beta` candidate.

Required path:

1. `npm run approve:beta`
2. `npm run promote:production`
3. `node tools/build/check-publish-ready.js --lane production`
4. hosted `/production` publish
5. hosted `/production` label verification
6. `npm run sync:public`
7. `npm run verify:public`

The public `sgwoods/public` sync is part of the production release contract, not a manual follow-up.

Production promotion must also start from a clean tree:

- the local source tree must be clean before `promote:production`
- the release machine must be on `main`, and local `main` must match `origin/main`
- the approved beta candidate must not have been promoted from a dirty source state
- the public sync step must validate the current `src/public/aurora-galactica.template.html` template and the production artifact must have been rebuilt from that exact clean checkout
- if either condition fails, production promotion should stop

Production keeps the approved beta runtime and regenerates only its documentation:

- `promote:production` rejects a `dist/beta` package whose file inventory no
  longer matches the inventory recorded by `approve:beta`, and requires a
  `release-notes.json` entry with a `sourceDoc` for the exact production version
- the production runtime is validated against the approved beta commit, build
  number, label and inventory rather than the recent-commit window; that commit
  must still be an ancestor of `HEAD`
- the regenerated documentation records its own `documentationCommit` (see
  `assets/production-documentation-provenance.json`), which must be a current
  release-prep head; the stale white-paper PDF is removed so
  `npm run white-paper:pdf:production` renders it again from that output
- a release-dashboard timeline entry with status `approved` additionally needs a
  matching `productionApproval` block and the readiness review approval line
- `npm run harness:check:production-promotion-contract` exercises these checks
- the `Release Contracts` pull-request workflow runs `npm test`,
  `npm run test:sim` (see [TEST_MAP.md](TEST_MAP.md)), the A8-pair test
  and the offline movement-shadow and replay-probe measure scripts (behavioral
  asserts only, without `--check` evidence comparison); `npm test` includes the
  fixture-only `harness:check:release-contracts:ci` checks, white-paper source
  completeness and release-wording consistency among them (no dependencies,
  `dist`, secrets or deployment rights); it does not replace the full production
  package gates above

## First-Class Hosted Documentation Requirement

The hosted documentation set is now part of the release surface.

Every hosted lane should carry:

- `project-guide.html`
- `platinum-guide.html`
- `player-guide.html`
- `release-dashboard.html`
- `release-notes.json`
- `build-info.json`

That requirement is now enforced by the publish preflight.

## Remaining Improvement Areas

The release gate is stronger than it used to be, but there is still room to
improve:

- make more live-lane checks automatic instead of relying on memory
- keep platform-only, application-only, and boundary harnesses clearly separated
- add stronger pack-contract validation as the second application becomes real
- keep docs refresh discipline boring and routine rather than exceptional
- formalize check ownership so every application-level change proves it did not
  leak into `Platinum`, and every platform-level change proves it did not alter
  hosted game rules unintentionally

## Related Docs

- platform guide:
  - [PLATINUM.md](PLATINUM.md)
- application-layer guide:
  - [APPLICATIONS_ON_PLATINUM.md](APPLICATIONS_ON_PLATINUM.md)
- release policy:
  - [RELEASE_POLICY.md](RELEASE_POLICY.md)
- release readiness review:
  - [RELEASE_READINESS_REVIEW.md](RELEASE_READINESS_REVIEW.md)
