# Local beta qualification: 1.4.3-beta.1, not published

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
