# Aurora: zero-subscription migration

Decision proposal, not authorization to switch services. Runtime baseline
a3d07bb1. Target: no new recurring project charges, not a promise of free
hardware, connectivity, domains or developer subscriptions. No billing access
was assumed. See [inventory](EXTERNAL_SERVICES.md) and [plan](PROJECT_PLAN_2026-10-28.md).

## D0. Establish actual cost and ownership (owner, 30-60 min)

Record vendor, owner, plan, renewal, actual invoice, 90-day peak usage and
other projects sharing each account in a private ledger. Check Modem, Linear
if connected, Web3Forms, Supabase organization and add-ons, outbound mail,
domain/DNS, GitHub, iCloud and developer tools. An older dashboard showed
Windigo Pro / Galaga Tribute. Verify the current project reference against
EXTERNAL_SERVICES.md. Do not downgrade a shared organization on this evidence.
No secrets, customer records, mailbox exports or invoices in Git.

## D1. Retire Modem first (G2, roughly half a day plus observation)

Production incident (2026-12-30): the GitHub Pages root served build
1.4.2+build.1218.sha.ea779a76 with an empty Web3Forms key. Submit still
posts that key, then claims a Modem draft opened on failure without checking
delivery. Confirmed by inspecting deployed HTML, not a live submission.
The last populated root was [1.2.3](https://github.com/sgwoods/Aurora-Galactica/commit/e1f2d3ae407d165164ca5953f3e549d07f31144b).
The first empty key was [1.3.0, May 5](https://github.com/sgwoods/Aurora-Galactica/commit/1af508129b8e9b710044760df0542aa5e0c51563);
13 successive root snapshots had empty keys. Source 0123dd0 allowed
WEB3FORMS_ACCESS_KEY to default to empty. Historical provider receipt and
the reason the variable was missing are unknown.

Release check: checkArtifacts runs tools/harness/check-packaged-feedback.js
against each final index.html without replacing its configuration. Require
approved form ID, explicit rejection handling, draft URI, tab reload recovery,
manual copy without another POST, and successful retry.
Test doubles exercise direct delivery separately; they cannot certify routing.
Session storage is per tab and path; clear fields to remove an unsent draft.
Keep the old inbox monitored until real end-to-end receipt is confirmed.

1.4.3 provisioning: Platinum Arcade Player Feedback was created under the
dedicated Platinum account. Its sole recipient is platinumarcade1981@gmail.com.
Visitor IP inclusion in notification mail was disabled and verified after
reload. On Dec 30, 2026 Platinum Gmail received the dashboard test and
the built-in browser submission PA-1533 from local dev 1357 (a9f008c1).
Subject and message matched; two submissions visible at Web3Forms.
Automated browser requests failed CORS and a separate command-line endpoint
probe returned 403. Keep automated checks isolated; verify hosted delivery
using a real browser and inbox on each lane.
Never substitute the previous account's form or treat a 2xx as inbox receipt.

1. Inventory inbox rules, app installations, pending submissions, GitHub
   issues including #249, and any Linear sync. Export unresolved reports
   privately; reconcile IDs and duplicates. Verify Web3Forms destination
   with a synthetic report; the success message alone proves nothing.
2. Preserve no-login reporting. Route Web3Forms to an owner-controlled
   mailbox on its [free plan](https://web3forms.com/pricing) if within quota.
   Replace the hard-coded Modem mail fallback and receipt. Use a dedicated
   alias, not a personal address. If removing Web3Forms too, offer copy
   report and a mail draft; this loses automatic delivery and needs user send.
3. Before rerouting, replace location.href with allowlisted origin/path in
   both paths. Never forward query strings, fragments, auth data or raw
   event logs. Use allowlisted diagnostics with preview and explicit consent.
   Never embed a GitHub write token or send private reports to public issues.
4. Maintainer summarizes sanitized reports in GitHub Issues with existing
   triage label, Context, build, repro and acceptance criteria. Manual triage
   replaces automated summaries. Update AGENTS.md, labels, legacy command
   alias, tests and docs together. Public issue forms optional for contributors.
5. Test success, missing key, offline, spam limits, mail fallback and URL
   redaction with dummy data; update harness:check:feedback-submit and the
   live transport check. Obtain separate authorization for live email and
   deployment. Verify delivered report through triage on each supported lane.
   Observe a week including cached builds. Only then revoke integrations,
   cancel Modem and verify invoice. Roll back to sanitized mail/copy on failure.

### D1 cancellation gate: reporting and history

### C1 comparison record (Toronto)

Jan 1 Platinum read-only Gmail audit: five matching conversations across
Pending and bug/feature subjects, all synthetic and labelled Aurora/Pending.
DEV PA-1361 (existing #278) and PA-1361B, beta PA-1384, production
PA143PROD1384, and local DEV build 1357 PA-1533: retain as delivery probes, no new issues.
Spam search for Aurora, Web3Forms or Galaxy Guardians returned no matches.
No messages opened or relabelled. This snapshot cannot establish week-long
coverage, historical Modem completeness or cached-build behavior. Review
new messages and final export delta at cutover, not just these five probes.

Jan 1, main 3f7fd749: old token revoked, replacement authentication and
channel history verified. Effective scopes channels:history, channels:read,
chat:write only. No replacement-token post yet. Keep a single sender.
25 triage/digest/Slack tests passed. Intercepted feedback-submit on local
dev and check-packaged-feedback on local beta and production passed. These
are synthetic, not fresh inbox evidence. GitHub inventory: 143 open issues,
two tagged triage (#242, #278); do not treat labels as the full backlog.
Before shutdown reconcile private pending, Spam, duplicates and legacy
reports with issue IDs, document human disposition per lane and observe
cached clients for a full week. Check for new Modem records since export;
preserve deltas privately and verify before removing access.

C2 crossover: #249 (originally 1.0.1) not reproduced by
`npm run harness:check:live-input:production` on 1.4.3 build 1384 in a
clean signed-out browser. A/D, Z/C, left/right deltas -109/+100, -95/+95,
-98/+98; eight non-GET requests blocked. Not proof for cached sessions.
79 persona-mode-parity VM checks passed, not full browser career equivalence.

Dec 30 baseline, not a parity day: launchctl reported 30 launches, last
exit 0, interval 900 seconds. One daily draft, empty errors.log. SHA-256
of installed review.cjs and shadow.cjs matched tools/digest at 0b9da490.
This measures scheduling and code identity, not content accuracy.

| Window ending 09:00 | Private draft | Modem / Slack evidence | Reconciliation |
| --- | --- | --- | --- |
| Dec 31 | 09:10 ET, 16 first-parent commits | Modem Slack post verified 09:01:48 ET | Counts reconciled; delivery confirmed |
| Jan 1 | 09:11 ET | Modem 09:01 Slack post verified | Match: 1 PR opened, no main commits, merges or issue events |
| Jan 2 | Pending | Pending | Open |
| Jan 3 | Pending | Pending | Open |
| Jan 4 daily | Pending | Pending | Open |
| Jan 4 weekly | Pending | Pending | Open |
| Jan 5 | Pending | Pending | Open |
| Jan 6 | Pending | Pending | Open |

Dec 31: local bare cache shows 76 total commits including 16 first-parent.
Draft and GitHub PR records: 19 opened, 16 of those merged, three still
open at cutoff (#270, #272, #289). Earlier #269 makes 17 merged. Both
reports count one issue event. Modem output history reports Slack send;
Dec 31 initial zero was a heading mismatch. Read-only history confirmed the
same bot as Jan 1, the Dec 30-31 Toronto window, 76 commits and 17 merged PRs.
The alternate "last 24 hours" matcher returned one candidate each day.
This verifies Modem delivery, not recurring replacement delivery.
Jan 1: bot enrollment verified,
one Owner-approved test accepted and read back by timestamp, bot ID and exact
text. One-time sender removed; no recurring posting authorized or enabled.

For each row record reviewed totals and discrepancies, not private text.
Missing evidence is unknown, never zero. Confirm quiet periods against
source activity. Investigate missed events before accepting parity; repeat
affected checks after fixes. Keep originals private and require separate
Owner cancellation approval even if every row passes.

Dec 30, 2026: replacement approved for parallel operation, NOT cancellation.
The local launch agent produced a private quiet-day draft. Compare Dec 31
through Jan 6 (Monday Jan 4 included) at 09:45 Toronto. Record missing days,
mainline vs all-commit totals, PR/issue events and actual Slack activity.
Keep active-day posts and Monday summaries human-reviewed; fold material
feedback themes into Monday review. No automatic issue creation or posting.

On a logged-in Mac with Node 22+, Git and authenticated gh, install once
with `node tools/digest/install-shadow.cjs`. The pinned scripts live under
`~/Library/Application Support/Aurora/Digest` with drafts, runs.log and
errors.log. Every 15 minutes, generate only missing outputs for the latest
completed 09:00 Toronto day, plus weekly on Monday. No daily backfill.
Starting Jan 4 the latest missing Monday retries until the next Monday cutoff.
Treat late drafts as retrospective: current issue states can differ from cutoff.
Stop via `launchctl bootout gui/$(id -u)/com.platinumarcade.aurora.digest`;
move the matching plist out of ~/Library/LaunchAgents before reinstalling.
Transfer private receipts separately. Do not run both machines concurrently.

Supplement: Aurora-Recovery/modem-supplement-1230.sealed, same separate
recovery key and utility as below. Local decrypted readback matched all
files. Contains workflow-prompts.rtf (five rendered texts), receipt.json
and 19 images named by SHA-256. Missing: 15 GitHub links returned 404
without authentication; nine Slack links need authorized originals.
No plaintext material in Git. On a second Mac independently download both
folders. Follow RECOVERY_266.md for key handling and utility verification.
Open each folder to its own tar, extract into separate empty private
directories. Check the base manifest and audit below. For the supplement
compare the 19 image hashes with filenames, parse the five prompt entries
and inspect the receipt. Keep the key and restored material private.
Do not count same-machine readback as independent verification.

Jan 1 follow-up: ZIP message captions identify five PR252 document captures,
five PR265 HUD/persona captures, one PR261 play example and the PR260 chart.
For PR260 see reference-artifacts/analyses/persona-score-history/aurora-expert-veto-comparison.png
at 277f69cf (semantic substitute, not verified original). Three PR251 links
absent from exported body. No matching size candidates among local project
PNG/PDF/HTML files for nine Slack files (excluding dependencies and Git).
Channel history access does not grant file downloads. Request authorized
originals or a private export; do not broaden bot permissions automatically.
Jan 1 after scope approval: Aurora-Recovery/modem-slack-0101.sealed
contains six PNGs and one PDF matching exported sizes and repeat downloads.
Two email HTML representations (244/805 and 415/1690 bytes) are partial,
not original messages. Keep inert. Local iCloud folder decrypted to private-artifacts/slack-0101-readback;
all nine reference IDs and hashes matched. Independent result below.
On a second Mac open this third folder separately as below, then run
`node tools/slack/verify.cjs /path/to/restored-dec30-supplement /path/to/restored-slack`.
Original receipts remain unchanged. Jan 1 authenticated GitHub attachment
requests followed by credential-free downloads from the GitHub asset host
recovered all 15 PNGs. Local iCloud readback private-artifacts/github-0101-readback
decoded 15/15 via sips and matched receipt lengths and hashes. 41/43 full;
the two partial Slack emails were test messages. A targeted search in the
connected Gmail account did not locate the originals; not proof of deletion.
Owner accepted both partial test emails. No other exception is implied.

### Second Mac drill

Passed 2027-01-01: Owner's iMac Terminal confirmation at revision 48e9fe6,
79 seconds. Four archives opened: 86 topics, 121 groups, 2,028 messages,
41 full attachments and two accepted partial test emails. Owner confirmed
five prompts, one topic and one image readable. No private samples retained
in Git. This closes recovery only, not the cancellation gate.

Preferred: on a second trusted Mac with FileVault, independently download
the four directories listed below into iCloud Drive/Aurora-Recovery. With
Node 22+ and a clean checkout, disconnect networking and run
`bash tools/triage/restore-modem.sh`. Use Apple Passwords "Aurora Archive Recovery Key"
only at the hidden prompt. Inspect the three Finder samples, close them,
then confirm. Temporary data under /private/tmp is removed on normal exit,
error or handled interrupt; after a crash check for leftover aurora-drill.*
directories. Record only counts, date, revision, elapsed time and outcome.
The --rehearse mode does not satisfy this gate. Manual alternative:

On a different Mac download these Aurora-Recovery directories independently.
Use RECOVERY_266.md for utility hash and key handling. From a current checkout
set CLOUD to the downloaded Aurora-Recovery path and KEY_FILE to the separate
0600 file. Use a private local volume outside sync and Git. Do not install
the scheduler on this machine. Run in a fresh shell with Node 22+ and unzip:

```sh
set -eu
umask 077
out=$(mktemp -d)
for pair in modem-1798645986171:base modem-supplement-1230.sealed:supp modem-slack-0101.sealed:slack modem-github-0101.sealed:github; do
  name=${pair%:*}
  target="$out/${pair#*:}"
  mkdir "$target"
  node tools/dev/recovery-stream.cjs open "$CLOUD/$name" "$KEY_FILE" > "$target.tar"
  tar -xf "$target.tar" -C "$target"
done
node tools/triage/check-restore.cjs "$out/base" "$out/supp"
node tools/slack/verify.cjs "$out/supp" "$out/slack"
node tools/triage/verify-github.cjs "$out/supp" "$out/github"
```

First check reports the initial 24 gaps. Later checks account for those
as 7 complete Slack files, 2 partial messages and 15 GitHub images. Inspect
five prompts, one topic and one image offline. Record duration, date,
revision and counts only. Keep HTML inert; securely retire temporary files
after review. Same-Mac checks do not satisfy this gate.

Jan 1 after #296: 191 scheduler launches, last exit 0, 900-second interval.
Read-only partial Monday rehearsal against GitHub: 24 first-parent commits,
28 PRs opened, 25 merged, one tagged issue active, two outstanding. Not a
completed window or delivery. Use one sender only per tools/slack/README.md.

Jan 4: compare daily and Monday separately, including tagged feedback-only
updates. Jan 6: reconcile seven daily windows plus Monday, noting missing
channel evidence separately from GitHub count parity. No automatic cutover.

Dec 30 reference investigation: 15 missing GitHub attachments trace to
PR251 (3), PR252 (5), PR265 (5), PR261 (1), PR260 (1). Authenticated
PR body lookup still matched 12 URLs, none on PR251; not proof of bytes.
Slack metadata lists six PNGs, one PDF and two HTML files. Obtain originals
through authorized sessions and preserve separately; do not overwrite snapshots.

Second Mac: follow RECOVERY_266.md key and utility verification for each
snapshot above/below. Extract only after successful open, into separate
private base and supplement directories. From repo root run
`node tools/triage/check-restore.cjs /path/to/base /path/to/supplement`.
Inspect five prompts manually, open a sample topic and image offline, record
machine alias, date, utility revision, elapsed time and counts without content.
Passing verifies this partial snapshot, not recovery of missing attachments.

Dec 30 closeout: #285 merged; confirmed the production announcement in
Slack at 15:37 ET. The channel includes an external participant. Never
forward the private engineering draft verbatim. No daily auto-send enabled.

Local manifest checks passed for all three files; ZIP integrity passed and
encrypted iCloud Drive files matched the local sealed set. After restoring
privately run `shasum -a 256 -c sha256` and
`node /path/to/repo/tools/triage/audit-export.cjs windigo.zip`.
Local result: 86/86 topics had summaries, matching distinct message counts
and matching message IDs across 121 groups and 2,028 messages. This is not
proof of source completeness. No attachment bytes in ZIP: 43 references
(34 GitHub, 9 Slack) with 16 distinct IDs. Verify access and retain needed
files privately; do not deduplicate on ID alone. Test independent restore.

Modem run history vs `node tools/digest/review.cjs daily --end YYYY-MM-DD`:
Dec 29: two PRs opened (#268, #269), one merged (#268), zero issue events.
Modem counted four commits; the replacement counts one mainline landing.
Dec 30: zero activity, skip Slack; Modem sent a private quiet-day email.
Modem used a 14:00:22 UTC boundary vs our 14:00:00. Retrospective agreement
on events is not seven live days. Keep daily and Monday drafts human-reviewed.

Dec 30 read-only inventory of five enabled jobs (functional summary, not
an exact prompt backup; keep private destinations outside version control):

- Daily Main Commit Summary, 09:00 Eastern: prior day activity, commits,
  PRs, issues, risks, direct pushes and release links.
- Weekly Main Commit Summary, Monday 09:00 Eastern: seven-day activity,
  feedback-to-fix links and outstanding requests.
- Email Topic Github Sync, midnight Eastern: check active email topics
  over 14 days, reject spam and account alerts, check duplicates, classify
  bug/enhancement, reconcile closures over 24 hours. Keep replacement
  human-reviewed to avoid two automatic issue writers.
- Generate weekly stories, Monday 15:27 UTC: maintain up to five material
  story changes from evidence and select highlights for notification.
- Weekly summary email, Monday 05:00 Eastern: inventory recipients privately.

Approved replacement: integrate stories into Monday notes, retain private
drafts and reviewed Slack updates instead of duplicate email, and keep issue
creation human-reviewed. Verify replacement delivery before retiring each
equivalent automation. Remove temporary files:read after independent recovery
and retest Slack access. No automatic posting, disablement or cancellation.

Dec 30 encrypted snapshot: iCloud Drive/Aurora-Recovery/modem-1798645986171.
Use the RECOVERY_266.md key procedure and recovery-stream.cjs open on this
directory to restore a tar of github.json, comments.json, windigo.zip and
sha256. Local iCloud readback matched all four source files byte for byte;
the independent four-part drill above subsequently passed.

Observed in shared Slack: daily 09:00 Toronto engineering notes and Monday
weekly recap. Keep destination IDs, private links and exports outside Git.

1. Inventory Modem topics, unresolved reports, issue mappings, decisions,
   attachments, prompts, schedules, delivery logs and integrations. Export
   permitted material privately without credentials. Record counts, checksums
   and gaps; restore a sample and verify a topic without Modem links.
2. Draft from GitHub PRs, issues and first-parent history between local 09:00
   boundaries. Separate verified releases (lane, version, play URL) from
   merged work, research and proposals. Include links, counts, direct pushes,
   risks and next steps. Weekly: trace feedback to fixes and open requests.
3. Compare privately for seven days including Monday. Check missing events,
   duplicates and stale links. Require approval before posting public-safe
   summaries only. Switch schedules without overlap, verify delivery and
   retain manual fallback. Require separate cancellation approval.

## D2. Keep account identity and score history (G6.3, 1-2 days + observation)

Owner direction (deferred): plan a separate Free organization for Aurora.
Do not downgrade Windigo's three-project organization or transfer anything
now. Check transfer eligibility, endpoint and identity continuity, backups,
SMTP and rollback before requesting approval. Prefer keeping the project
and endpoint without a database rewrite. [Free limits](https://supabase.com/pricing): 500 MB database,
5 GB egress, 1 GB file storage, 50,000 monthly active users, two active free
projects; inactive projects may pause after one week. No automatic backups.
Recheck [organization billing](https://supabase.com/docs/guides/platform/manage-your-subscription)
and current eligibility before acting. If other projects require Pro, evaluate
a supported project transfer separately, never delete and recreate production.

1. Measure actual usage including anonymous board refreshes, auth volume
   and database size. Aim below 70% of each limit at peak. Confirm downtime
   tolerance: paused service means no new sign-in or live scores; local play
   is not cloud sync. If unacceptable, keep current service until a replacement
   meets availability and restore requirements. No artificial keepalive.
2. Verify SMTP before billing changes. [Default Auth mail](https://supabase.com/docs/guides/auth/auth-smtp)
   is team-only. Keep working no-cost SMTP or test [Resend Free](https://resend.com/pricing)
   with a verified existing domain, server-side credentials and tracking off.
   A new domain may cost money. Verify non-team signup, confirmation,
   password reset and return URL per lane, expiry and resend limits. Do not
   disable confirmation. Retain prior SMTP settings securely for rollback.
3. Independently of the code archive, provision daily encrypted off-machine
   [database exports](https://supabase.com/docs/guides/platform/backups).
   Verify auth identities, password-based login, roles, schema, functions,
   triggers, grants, RLS, settings and any storage objects separately; do
   not assume a default dump covers managed schemas, secrets or object data.
   Test isolated restoration with outbound mail disabled. Target <=24h loss,
   <=4h recovery, 7 daily and 4 weekly copies; alert on stale backups.
4. Compare per-game counts, ranks and user links before/after. Check public
   reads, wrong-user denial, authenticated RPC, no client verification,
   both cabinets, My Scores across browsers, local fallback and reconnect.
   Run harness:check:supabase-data-api-contract and
   harness:check:security-auth-replay-storage plus staging end-to-end tests.
5. Owner approval only after restore and tests. Take a fresh backup and
   record baseline, change plan in a quiet window, repeat checks immediately,
   at 24h and after a week. On outage restore service/plan with approval;
   never overwrite newer scores with a stale dump. Reconcile writes before
   any data restore. Self-hosting adds patching, availability and mail work;
   switching auth vendors adds password and user-ID migration. Neither first.

## D3. Keep or decouple (G1/G2/G6, one review per quarter)

- GitHub Codex-Test1 and Aurora-Galactica were public at audit. Keep
  [Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)
  and [standard public Actions](https://docs.github.com/en/actions/concepts/billing-and-usage).
  Check artifact retention, LFS, third-party apps and spending controls.
  PUBLIC_REPO_SYNC_TOKEN is for publishing, not gameplay. Preserve access.
- Optional YouTube embed: disable playlist if unavailable. No video upload
  service required. Local scores/settings and replay storage are browser
  data, not covered by account sync. No hosted AI needed for play.
- Development: Git, Node/npm, browser tooling and local BM25 can operate
  without paid inference. Ollama optional. Audit Codex, Claude, no-mistakes
  and other account charges separately; retain review and CI checks even
  if using manual reviewers. No mandatory Linear runtime found.
- iCloud is recovery, not game hosting. Do not remove it until two encrypted
  copies exist on independent media, one off-site, and a second machine
  restores them with separately held key. See [recovery](RECOVERY_266.md).
  Existing drives may avoid subscriptions; hardware is not inherently free.
- Recheck provider quotas and bills before each cutover and quarterly.
  Done means zero project-specific invoices across two cycles, no lost
  feedback or score history, working non-team mail and a timed restore.
