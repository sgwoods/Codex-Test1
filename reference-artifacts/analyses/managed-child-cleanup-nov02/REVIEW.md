# Managed Child Cleanup Follow-Up

Baseline3439042ec7716033ebd3ed9e4b95eb942e3083f9 (verified origin/main), issue259.
Tooling only; no browser, server, account, score, runtime or release changes.

## Reproduction And Fix

Initial focused suite:16/17 pass; detached SIGTERM-resistant child returned
incomplete. Ten focused repetitions reproduced3 failures. With target-level
diagnostics, another10 reproduced3 failures: SIGKILL on remembered groups
returned EPERM. The old implementation made that failure permanent even when
a subsequent complete snapshot showed all observed processes terminated.
This identifies the failing operation; the OS-internal cause of EPERM is not
proven. The shutdown-handler case did not fail in these baseline repetitions.

EPERM now remains pending and is retained in cleanup.signalErrors. Only a
successful process-table inspection begun after the failure can resolve it,
and only when no live member of that group/PID remains. A stale in-flight
inspection cannot clear it. Unresolved errors, live targets, inspection errors,
missing close and other signal failures remain incomplete. The1500ms cleanup
bound,500ms escalation, original timeout/cancellation error and observed-only
scope remain unchanged. No verified assertion was relaxed.

## Checks

- Five new fake-backend cases: absent target, zombie target, live EPERM target,
  failed inspection, and an in-flight snapshot predating EPERM.
-20 sequential focused repetitions:40/40 real detached cleanup cases passed.
- Three complete managed-child suites:22/22 each,66/66 total.
- node --check and git diff --check passed.
- Real tests signal only fixture-owned processes; fake tests assert unrelated
  fixture PIDs never receive signals. No unrelated processes were killed.

Commands: node --test tools/testing/managed-child.test.js; repeat driver and
hash-bound raw logs are retained in the specialist worktree at
private-artifacts/managed-child-cleanup-nov02/{repeat.js,receipt.json,
baseline-repeats,diagnostic-repeats,fixed-repeats,full-fixed}.
Real-process tests require unsandboxed process-table access on this macOS host.

## Limits

No OS containment or guarantee for unobserved detached processes. The existing
detached-startup-race regression still reports detachedDescendants:not-verifiable
and preserves its explicit error warning, even when observed cleanup is verified.
PID/group reuse and snapshot observation gaps remain existing limitations.
Results are macOS/Node25.9.0, not a new Linux/browser qualification. This fixes
the reproduced intermittent EPERM bookkeeping issue, not all possible causes
of incomplete cleanup; issue259's broader containment follow-up remains open.
