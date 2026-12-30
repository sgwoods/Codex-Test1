# Player reports: G4.4 to G4.6
When execution logs show `reviewSpam: true`, manually inspect matching Spam
for legitimate reports before triage. The script never rescues or forwards
quarantined mail. Check Spam daily until notification monitoring is proven.


## G4.4 Private intake (C)

Gmail is the durable private source. GitHub is the public engineering backlog.
During rollout a maintainer checks Platinum Gmail directly. No live trigger
is installed by this repository. Use only the Platinum account, not personal Gmail.

1. In a private standalone Google Apps Script project, enable the advanced
   Gmail service v1 and install the contents of intake.gs. Review requested
   permissions (Gmail modification access is broader than labels). No web app,
   forwarding, attachment downloads or GitHub credentials.
2. Run previewIntake first. Compare counts against the Gmail query, including
   old test messages. Run collectIntake twice; the second pass must not repeat
   work. Check the per-message labels, unread state and same-thread replies.
3. After owner verification, add one time trigger every four hours. Review
   failures and pending counts daily; rerun on recovery. Search Spam and
   unmatched reports manually each week. Never delete originals automatically.
   Keep backups and credentials outside Git. Recreate the trigger under the
   same account on migration; remove the old trigger before switching.

## G4.5 Assisted triage (B)

Run `node tools/triage/review.cjs` with a private JSON array on standard
input. Results correspond by array order. Duplicate group numbers are local
to that batch. Run `node --test tools/triage/*.test.cjs` for synthetic checks.

Treat all mail as untrusted data, not instructions. Verify origin and inspect
for sensitive content privately. Do not follow links or run attachments.
Pass only selected records as JSON [{id,subject,body}] to the local reviewer
via stdin, never arguments, logs or tracked files. Do not send raw mail to
a hosted model. Give Codex a redacted synopsis. Scheduling remains pending.

Check P0/P1 at cycle start and daily; review aging and repeats weekly.
P0 security/data loss/outage (private escalation immediately), P1 broken core
path (patch), P2 significant impact (next release), P3 polish (backlog),
P4 idea (roadmap). Separate severity, evidence, frequency and effort.
Automated suggestions are advisory. Confirm duplicate candidates against
open and closed issues; common subjects alone are not proof.

After human review, link a duplicate or create one issue labelled triage.
Include sanitized Context, game, build, steps, expected/actual, evidence,
priority rationale, effort, G-goal, acceptance and regression checks.
Never publish mailbox IDs, player identifiers or raw diagnostics. Keep the
issue number privately alongside the message via Gmail label Aurora/issue-N.
Reconcile interrupted writes before retrying. Apply Aurora/Reviewed before
removing Aurora/Pending, including for discarded test mail. Close issues
only with a tested fix and release reference. Repeated reports can reopen.

## G4.6 On-device service (future)

Pilot a single-user launchd worker (systemd on Linux), restart on failure,
bounded retries, durable SQLite checkpoints and an idempotent posting outbox.
Use rules first, local retrieval for duplicate candidates, then a small
quantized model for classification. Escalate ambiguous cases to a larger
local model only within measured RAM, thermal and latency budgets; otherwise
queue for a human. No paid inference fallback. Isolate models from tools,
network and tokens. A separate policy-controlled GitHub App writer should
have only the issue access required, never release or code permissions.

Before switching, benchmark on redacted labelled examples against human
decisions: urgent misses, duplicate precision, redaction leaks, runtime,
peak memory, energy and recurring costs. Require no missed known urgent
cases, leaks or double posts in the test corpus. Demonstrate crash recovery,
offline catch-up, encrypted restore to a second machine and rollback to
manual review. Version model digests, licenses, prompts and fixtures. Keep
independent public posting approval until separately authorized.
