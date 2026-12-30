# Release Readiness Review

## Current Read

December 30, 2026: `1.4.3` is approved for production publication subject to
all final checks. [Beta qualification](docs/qual143.md) covers build 1384
(832a6301), including player-confirmed score persistence and feedback intake.
Approval is not proof of deployment. Verify hosted build-info and delivery.

### Previous Production Decision

October 24, 2026: `1.4.2` is approved for production publication, conditional
on all final release gates. This document does not certify deployment; the
deployed lane's `build-info.json` is the authority for current identity.
The previous production release is `1.4.1`.
Accepted beta is 1.4.2-beta.5 / build 1218 / ea779a76. Acceptance record,
October 24: the user accepted gameplay and reported successful password
recovery. A live Guardians 160-point run persisted after reload; the Aurora
live account view retrieved the user's 2680-point beta5 result.
Expert inconsistency remains documented. No new gameplay tuning is included.
Runtime source and production-documentation source are recorded separately.
See reference-artifacts/analyses/beta5-release-oct24/acceptance-oct24.md.

### Earlier Beta Assessment

October 24, 2026: the authorized beta target is `1.4.2-beta.5`, with matching
development line `1.4.1.6`. Publication is conditional on the release gates;
this source document does not itself certify deployment. Check lane build-info.

At that assessment, production was `1.4.1` at `54398ff5`, built June 11, 2026,
as fetched on October 24. Hosted beta before this cycle is `1.4.1-beta.1` at
`edd6a736`. Local beta.2/.3/.4 packages were not hosted beta releases.

The new candidate adds player-visible challenge-flow repairs, stronger shared
Professional control, per-game account scoring, recovery and history fixes.
It is a candidate for production evaluation, not approved for production.
Expert inconsistency is accepted for beta. Full score anti-cheat validation,
legacy history reconciliation and sparse leaderboard presentation remain limits.

Before production: accept the exact hosted beta's account save/reload and reset
flow, complete listening and sustained-play review, close production review
dispositions and security gates, then obtain explicit production authorization.
Prior live account evidence qualifies beta.4 only; mocked beta.5 checks do not
replace that exact-hosted acceptance. See RELEASE_NOTE_1.4.2_BETA_5.md.

## Historical Production Packet

Aurora `1.4.1` is the previous production release.

Verified June 11, 2026, when `1.4.1` was published:

- hosted `/production`
  - production quality family: `1.4.1`
- hosted `/beta`
  - accepted review family: `1.4.1-beta.1`
- hosted `/dev`
  - forward review line: `1.4.1.1`

For exact active labels, use each lane's `build-info.json`. This section is
the historical production-facing posture for the explicit `1.4.1` promotion
packet.

## What This Production Release Means

`1.4.1` is a production quality release for the Platinum-hosted Aurora family.
It does not claim a new minor product family. It promotes the accepted beta
review line into production with:

- Stage 3 / Challenge 1 gameplay keepers for groups 2, 3, 4, and 5
- Stage 3 group 1 preserved as blocked under current group-level controls
- Stage 7 candidate generation paused after yielding RED/trial/batch/compiler
  infrastructure rather than a production runtime keeper
- repaired beta sign-in/input behavior
- clearer settings/theme presentation
- foreground audio balance and public/private reference-audio boundaries
- refreshed security-release evidence and production preflight discipline

## Current Public Quality Position

The public `1.4.1` release should be read as a targeted trust and quality
follow-through release. It is not a complete Galaga-conformance claim.

Current high-value interpretation:

- accepted Stage 3 groups 2, 3, 4, and 5 are dev-visible gameplay keepers now
  carried into the production packet
- Stage 3 group 1 still needs lane/type-specific phrase controls or
  reference-path backing before another fast-lane attempt
- Stage 7 remains a paused research lane, with its process infrastructure
  reusable for future challenge-stage work
- public score submission remains disabled/guarded pending server-validated
  score writes
- private Galaga reference clips remain local/private-only and are excluded
  from public artifacts

## Evidence Supporting The Production Packet

The `1.4.1` production packet is supported by:

- accepted hosted `/beta` manual smoke review
- production security review showing zero tracked issues
- production account/sign-in feedback smoke
- public-safe production account-input expectation
- audio theme phase, runtime recovery, and foreground-vs-pulse balance checks
- release conformance dashboard and conformance economics evidence
- documentation freshness and release-note linkage checks

Durable source documents:

- [README.md](README.md)
- [PLAN.md](PLAN.md)
- [PRODUCT_ROADMAP.md](PRODUCT_ROADMAP.md)
- [PROJECT_STATE_AND_CONFORMANCE_PROGRAM.md](PROJECT_STATE_AND_CONFORMANCE_PROGRAM.md)
- [PLATINUM.md](PLATINUM.md)
- [APPLICATIONS_ON_PLATINUM.md](APPLICATIONS_ON_PLATINUM.md)
- [RELEASE_POLICY.md](RELEASE_POLICY.md)
- [TESTING_AND_RELEASE_GATES.md](TESTING_AND_RELEASE_GATES.md)
- [CODE_REVIEW_MODEL.md](CODE_REVIEW_MODEL.md)
- [SECURITY_ISSUES_RESOLUTION_PLAN.md](SECURITY_ISSUES_RESOLUTION_PLAN.md)
- [RELEASE_NOTE_1.4.1_PRODUCTION.md](RELEASE_NOTE_1.4.1_PRODUCTION.md)
- [RELEASE_NOTE_1.4.1_BETA_1.md](RELEASE_NOTE_1.4.1_BETA_1.md)
- [release-dashboard.json](release-dashboard.json)
- [release-notes.json](release-notes.json)
- [release-manifest.json](release-manifest.json)

## Code Review And Boundary Read

The platform/application boundary is acceptable for this release. The release
does not change the major Platinum product promise; it hardens the current
multi-game shell, Aurora gameplay review lane, account surface, theme/audio
settings, public artifact boundaries, and production preflight gates.

Remaining future work:

- implement server-validated public score writes before enabling public score
  submission
- split deeper platform developer controls from ordinary game settings in a
  later shell polish cycle
- give Galaxy Guardians more game-owned conformance and gameplay depth on the
  iMac lane before increasing its production claim
- move Stage 3 group 1 through lane/type-specific challenge phrase controls or
  reference-path backing rather than whole-group retuning

## Recommendation

Recommendation: keep `1.4.1` as the current production quality line once the
hosted production publish is verified. After publication, verify the hosted
production build stamp, account surface, public-safe audio/theme behavior, and
score-submission guard.
