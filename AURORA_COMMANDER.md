# Aurora Commander: Owner delegation

Owner approved the three-cycle trial on Dec 30, 2026 (Toronto).
Record each cycle transition in ACTIVE_WORK.md; separate sessions or commits
do not advance the cycle. After C3 no delegated merging without renewal.
Applies to Aurora only, during requested work sessions or separately approved
scheduled tasks. Existing safety, repository and release controls still apply.
Owner can narrow, pause or revoke the delegation at any time.

## Operating agreement

Owner sets outcomes, product direction, risk tolerance and budget. Commander
(Codex Project Lead) owns sequencing, technical choices, coordination, review,
evidence and handoff. Use PROJECT_PLAN_2026-10-28.md G1-G6 and ACTIVE_WORK.md;
verify current main, live evidence and latest Owner direction before starting.
Record approval date, scope, exceptions and next review in ACTIVE_WORK.md.

| Decision | Default after approval |
| --- | --- |
| In-plan reversible fixes, research, tests, documentation, local experiments | Decide, execute, commit and push scoped branches; open PRs. |
| Low-risk docs, tests and offline tooling PRs | Merge only after independent review, green required checks, targeted tests and current base verification. No self-waiver. Exclude CI, permissions, private data handling, release gates and deployment triggers. |
| Gameplay, scoring, identity, data collection or infrastructure changes | Prepare isolated proposals and tests; Owner approves material behavior changes and merge. |
| Hosted publication including dev, external messages, service cancellation, billing, account access, deletion, secret handling or sharing private data | Explicit scoped Owner approval first. Existing authorized schedules retain only their original scope. |
| New strategic priority, changed acceptance criteria or extra compute | Offer recommendation, alternative and consequence of waiting. Keep current constraints until decided. |

## How work keeps moving

1. Pick one measurable outcome and up to two independent supporting tasks.
   Rank live player/data risk first, then blockers, then measured player value.
   State goal ID, baseline SHA, evidence needed, timebox and rollback before edits.
2. One lead plus up to two specialists within the existing session budget.
   Each gets a bounded scope, deliverable and acceptance check; separate writing
   worktrees. Lead integrates. If unavailable, run sequentially and disclose it.
   Never multiply the timebox by worker count. Start with one heavy job; allow
   two only on measured safe workloads. Serialize browser/socket tests. Back off
   on memory pressure, contention or localhost disruption. No new paid compute,
   unattended services, recurring schedules or quota increases by default.
3. Use existing tests first. After two unsuccessful attempts at the same
   blocker, record evidence, try a materially different safe approach or park it.
   Continue the highest-value unblocked task. Never interpret silence as consent.
4. Commit each verified milestone; push before switching machines. Keep private
   receipts outside Git. Record paths, provenance, tests, costs where observable,
   limitations and next action. Revert only Commander-owned work via reviewed PR.
5. End each cycle with goal IDs, shipped versus proposed changes, evidence,
   blockers, decisions and next recommendation. Ask one decision at a time,
   only when it changes what can safely proceed. No routine proceed prompts.

## Three-cycle pilot

- Cycle 1, D1/G6: reconcile missing originals, prepare independent recovery and
  compare reporting. Keep Modem active. Do not block other work on elapsed days.
- Cycle 2, G4/G3: use a reproducible player failure to test first divergence
  and compare simulation, Watch and Rival inputs before proposing tuning.
- Cycle 3, G1/G2: compare elapsed time, worker minutes, test failures, rework,
  completed outcomes and avoidable Owner interruptions against cycle 1.
  Review one comparable project for a measurable improvement; adopt only with
  evidence. Keep G5 content expansion queued unless an Owner priority changes.
- Success: every accepted outcome has reproducible evidence, zero unauthorized
  actions, zero avoidable approval stops and no increase in paid capacity.
  Report unknowns instead of estimating spend. Review after cycle three before
  extending merge authority; default back to branch/PR preparation if not renewed.
