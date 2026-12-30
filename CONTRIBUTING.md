# Contributing

This project is still in prerelease. We are optimizing for fast iteration,
reference-backed fidelity work, and safe collaboration.

## Core Rules

- Edit source files under:
  - `/Users/steven/Documents/Codex-Test1/src/`
- Do not hand-edit generated build output under:
  - `/Users/steven/Documents/Codex-Test1/dist/`
- Rebuild after source changes:
  ```bash
  cd /Users/steven/Documents/Codex-Test1
  npm run build
  ```
- Prefer evidence-backed gameplay changes:
  - manual
  - reference videos
  - harness scenarios
  - real playtest captures

## Useful Orientation

- Project overview:
  - `/Users/steven/Documents/Codex-Test1/README.md`
- Source orientation:
  - `/Users/steven/Documents/Codex-Test1/SOURCE_MAP.md`
- Architecture:
  - `/Users/steven/Documents/Codex-Test1/ARCHITECTURE.md`
- Reference-to-behavior baseline:
  - `/Users/steven/Documents/Codex-Test1/REFERENCE_BASELINE.md`
- Roadmap:
  - `/Users/steven/Documents/Codex-Test1/PLAN.md`
  - `/Users/steven/Documents/Codex-Test1/PRODUCT_ROADMAP.md`

## Branching

- Use the `codex/` prefix for working branches
- Suggested examples:
  - `codex/challenge-fidelity-pass`
  - `codex/stage4-collision-tuning`
  - `codex/reference-baseline-docs`

## Building And Running

- Build the game:
  ```bash
  npm run build
  ```
- Promote the current dev build into the stable production artifact:
  ```bash
  npm run promote:production
  ```
- Promote the current built output into a beta snapshot:
  ```bash
  npm run promote:beta
  ```
- Publish a generated lane into the public Aurora repo:
  ```bash
  npm run publish:check:beta
  npm run publish:beta
  npm run publish:check:production
  npm run publish:production
  ```
- `npm run publish:production` now includes:
  - hosted production publish verification
  - `npm run sync:public`
  - `npm run verify:public`
- `node tools/build/verify-live-lane.js --lane ...` should be treated as a
  runtime-asset check too, not just a build-info check. If a lane uses files
  under `assets/` at runtime, those files are part of the publish contract.
- Production promotion is expected to start from a clean tree; dirty source state should be fixed before promoting.
- Conformance reports normally match the latest four commits. For older
  reports only, the freshness check can accept a first-parent baseline among
  the latest 32 if its net diff contains only listed evidence paths and
  permitted ingestion timestamp/branch/commit changes. Unknown inputs,
  missing history or changed payloads require a fresh report. Build again
  after refreshing; packaged dashboard checks still apply.
- Production release/public sync is also expected to run from a current Aurora checkout:
  - branch must be `main`
  - local `main` must match `origin/main`
  - the current `/Users/steven/Documents/Codex-Test1/src/public/aurora-galactica.template.html` must be the template being synced
- If you need to rerun only the top-level public sync after production is already live:
  - stay on current clean `main`
  - keep the current tokenized public template
  - make sure local `/Users/steven/Documents/Codex-Test1/dist/production/build-info.json` matches the live production lane exactly before `npm run sync:public`
- If the public Aurora project page still shows stale release/build/focus data
  after a production publish, treat that as a release-path failure, not a
  cosmetic follow-up.
- The main local playable build is generated at:
  - `/Users/steven/Documents/Codex-Test1/dist/dev/index.html`
- Preferred local handoff/startup command:
  ```bash
  npm run local:resume
  ```
- The beta-ready snapshot is generated at:
  - `/Users/steven/Documents/Codex-Test1/dist/beta/`
- The stable production artifact is generated at:
  - `/Users/steven/Documents/Codex-Test1/dist/production/`
- Replay a saved gameplay session:
  ```bash
  npm run harness -- --session /absolute/path/to/neo-galaga-session.json
  ```
- Run a built-in scenario:
  ```bash
  npm run harness -- --scenario stage3-challenge
  ```
- Run a batch:
  ```bash
  npm run harness:batch -- --profile quick
  ```

## Gameplay Change Expectations

If a change touches gameplay, include at least one of:

- a matching harness run
- a batch report
- a real playtest note
- a reference artifact comparison

If a change is fidelity-driven, tie it back to:

- `/Users/steven/Documents/Codex-Test1/reference-artifacts/`
- an open GitHub issue
- a measurable harness target where possible

When adding a new durable video/image reference, catalog it under:

- `/Users/steven/Documents/Codex-Test1/reference-artifacts/analyses/`

and include:

- a short `README.md`
- source path or provenance
- what kinds of comparisons it is safe to use for
- extracted stills if they help repeated review

## Release / Build Identity

- Versioning policy:
  - `/Users/steven/Documents/Codex-Test1/RELEASE_POLICY.md`
- Every build carries:
  - version
  - build number
  - commit
  - branch
  - dirty/clean state
  - Eastern timestamp

## Good Collaboration Defaults

- Keep comments targeted and high-value
- Prefer small, reviewable steps
- Preserve reference-backed rules once they land
- Call out uncertainty instead of guessing when original Galaga behavior is not yet settled

## Current Working Priorities

1. Build a stronger autonomous baseline against original Galaga
2. Keep later-stage survivability and challenge-stage fidelity moving
3. Make collaboration safer with clearer docs, issue hygiene, and repeatable harness evidence
