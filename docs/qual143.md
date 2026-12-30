# Production 1.4.3, December 30, 2026

Release checkout 5d43f129, public f2db9f0, Pages 52834700737.
Production 1.4.3+build.1384.sha.832a6301 passed publish:production
including 12 live assets, public sync and hosted smoke. Archived
[smoke report](../reference-artifacts/analyses/production-143/latest-production.json)
and adjacent PNG from harness-artifacts/hosted-lane-smoke, 20:37 UTC.
Production form PA143PROD1384 reached Platinum Inbox without optional
context. Check the next scheduled label. Release announcement sent via
Slack email bridge; confirmed in the channel at 15:37 ET. #285 merged
58a83a56. At 15:45 ET the production probe was still Inbox-only, before
the next expected four-hour cycle. Do not run the collector manually for it.

## Hosted 1.4.3-beta.1

After #279 and evidence refresh #280, clean main 832a6301 build 1384
published to DEV f6a5048 and beta dcc1ba3. Initial Pages artifact lookup
failed; retry 52804991232 succeeded. Both verify-live-lane checks and
hosted smoke tests passed (harness-artifacts/hosted-lane-smoke/latest-beta.json).
Beta scan: zero tracked security issues. BUILD and release notes matched.
PA-1384 reached Inbox. Live personal scores remained visible after reload.
Recent Replays advanced past four seconds for Aurora and Guardians.
Pilot-card replay shortcut not confirmed. No live score inserted.

Player confirmed normal movement. Two hosted runs of npm run
harness:check:live-input:beta measured the ship from visible canvas pixels,
blocking non-GET requests. First run A/Z/Left -109/-103/-105 px, D/C/Right
+107/+103/+109 px. Integrated rerun passed all six keys (9 requests blocked).
This tests displacement, not internal reset events. #281 merged without
changing the hosted runtime. Earlier in-app reload showed only an October
entry. Player screenshots subsequently showed Aurora My scores live:
2,440, stage 1, Dec 30, 1.4.3-beta.1, Replay available. Player confirmed
the row persisted after reload in that browser; initials alone cannot establish
the same account across browsers. Narrow views clipped stage and build text.
At 13:27 ET a manual collectIntake run queued 1 of 1, no spam flag.
Platinum Gmail confirmed Aurora/Pending on PA-1384. This verifies the
collector separately from scheduling. #282 merged b14c5873. Hosted beta
matched the approved local inventory; production package 1.4.3 build 1384
retains runtime 832a6301. Production security scan: zero tracked issues.

G4/D1: Google logged a completed time-driven collection at 12:19 ET,
before PA-1384. Dec 29-30 09:00 Toronto digest had zero merges before cutoff;
no corresponding live Modem comparison confirmed. Keep replacement draft-only.

## Earlier candidate

After merges #275-277, candidate aa3a197a build 1380 passed the local beta
security scan (zero tracked), PDF/21 slides, release contracts, docs, dev
feedback fixture and 28 focused tests. Intermediate generated evidence was
present during packaging; regenerate on clean main before publication.
Review P2 release-tooling-review: package.json changed only the version,
machine authority matched and publish:check:beta rejected a non-main branch.
No hosted beta test or approval yet. Analytics rollout remains excluded.

## Historical rehearsal

Tested origin/main 04fff4dd on codex/qual143 (package 1.4.2-beta.5).
Requested d4f29e88 diverges: nine commits unique to that baseline, one
unique to main. Results do not qualify d4f29e88.

- npm run build passed (dist/dev/index.html only, not a beta candidate).
  Packaged release details and release documentation contracts passed.
- Beta security check without --write: zero tracked issues, artifact scan
  skipped. Dev reported six tracked items; that is not a beta assessment.
- No dist/beta: assembly requires prohibited promotion. White-paper
  presentation failed because dist/beta/white-paper.html is absent.
- Code review gate failed: stale packet. Beta preflight stopped at the
  main-only branch requirement; later checks remain unverified.

## Subsequent isolated rehearsal (not release approval)

Local packaging of 04fff4dd produced 1.4.2-beta.5+build.1359.sha.04fff4dd.beta,
not 1.4.3. PDF and 21-slide presentation passed after rendering. SEC-005
flagged the dedicated public fallback constant FEEDBACK_EMAIL in index.html;
review the exception narrowly, without exempting other metadata. Review packet
69666568 passed for a docs-only delta. Repeat on the actual candidate on main.
No public deployment. Rehearsal reports stay in the isolated qual143 checkout.

## D1 evidence, Dec 30

DEV 1361 synthetic retry reached Inbox directly. Authorized Gmail preview
2 candidates; three manual runs queued 2, 1 (fresh probe), 0. Four-hour
timer installed; check first unattended execution and failure notifications.
The queue labels only. Keep manual review before issue creation.

GitHub snapshot: 126 issues, 29 comments. Native export v1 passed ZIP test
and every JSONL row parsed against manifest counts across ten resources,
including 86 topics and 2,028 messages. Keep private. No separate automation
or attachment resource: capture instructions and check attachment recovery.
Inventory: daily and Monday main summaries, midnight email topic GitHub
sync, weekly story generation and weekly summary email. No schedules changed
in Modem. Require encrypted off-machine recovery and owner cancellation approval.

Seven daily drafts ending Dec 22-28 Toronto reconcile with weekly --end
2026-12-28: #266 and #267 match the posted weekly recap, zero unmatched
commits and no explicit feedback fixes. Not seven live days of comparison.
Draft only; current backlog counts are not historical. Verify product wording,
release links and shared-channel suitability manually before any future send.
