# Local recovery and handoff (G6.3)

From the intended checkout root, with Node and Git on macOS or Linux:

    node tools/dev/portability.js startup
    node --test tools/dev/portability.test.js

Startup is offline and read-only. Exit 0 means no detected interruption;
2 means review dirty files, detached HEAD, pending Git operations/locks,
shared stashes, tracking divergence or an open handoff. Exit 1 means the
check failed. Do not clear locks, pop stashes, reset or resume automatically.
Use git status locally and confirm ownership first. Tracking uses local refs
only; null means no upstream comparison, not proof of publication. Linked
worktree count includes this checkout; other checkouts are not inspected.
Directory presence is not proof of coverage. No processes or hosted state
are checked.

## Codex or Claude

Read AGENTS.md, ACTIVE_WORK.md and AGENT_WORKFLOW.md. Compare the reported
branch and full SHA with the assignment. For interrupted work, keep a short
private-artifacts/portability/IN_PROGRESS.md in the ignored checkout-local
directory. Startup detects its presence without printing contents.
Hand the receiving agent a reviewed summary through an authorized channel:

    Owner and scope; baseline and current SHA; branch; dirty work location
    Last completed step; exact tests and results; failures and blockers
    Evidence scopes and trusted manifest IDs; missing machine-local inputs
    Next safe action; approval limits; who will integrate

Claude needs no Codex history or account access. A clone does not carry the
marker, stashes, uncommitted edits or ignored evidence. Confirm transfer with
the lead before retiring the marker. Never include secrets, account state,
raw chats or credentials. Handoff grants no publishing authority.

## Inventory and verify

At baseline 3439042e the isolated checkout had reference-artifacts/ and
harness-artifacts/ (including a tracked patch), but no private-artifacts/,
reference-video/ or reference-analysis/. The latter paths are ignored.
Inventory on the machine holding the evidence, not an empty worker.
Examples from ACTIVE_WORK.md, one reviewed directory per new ID:

    node tools/dev/portability.js inventory expert01 private-artifacts/persistent/expert-body-veto-oct29
    node tools/dev/portability.js inventory player01 private-artifacts/player-quality-nov01
    node tools/dev/portability.js verify expert01 /mnt/restored-project

The restore root must be separate and contain the same relative scope,
e.g. /mnt/restored-project/private-artifacts/persistent/expert-body-veto-oct29.
No files are copied, uploaded, decrypted or restored. Use an independently
trusted manifest in private-artifacts/portability/expert01.json in the
checking checkout (create the ignored directory privately on a new machine).
Keep a protected independent copy of each manifest. Git ignore is checked
before use. New files are exclusive, mode 0600; do not force-add them.
The recorded HEAD identifies the inventory checkout, not the evidence build.

Scope must be a named private-artifacts subdirectory or one of the other
four roots above or its subdirectory. All eligible regular files count,
including tracked files. Use trusted, stationary, pre-screened evidence only.
The name filter is not a content scanner. It skips hidden entries, worktrees,
node_modules, portability, iCloud recovery packages, common secret-like names
and names outside the conservative ASCII allowlist in tools/dev/portability.js.
Skipped counts are directory entries, not recursive totals. Review every
exclusion before claiming coverage. Eligible links and special files fail.
Missing or empty eligible sets fail. Verification compares relative paths,
sizes and streamed SHA-256; missing, changed or extra eligible files exit 1.
Excluded entries, permissions and empty directories are not verified.

The historical 156-file drill in ICLOUD_RECOVERY_2026-10-31.md is separate.
Fixture tests do not prove current archive coverage, independent storage or
lost-machine key recovery. Next: verify each approved scope against a real
independent restore and record totals and exclusions privately.
