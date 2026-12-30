# Aurora: zero-subscription migration

Decision proposal, not authorization to switch services. Runtime baseline
a3d07bb1. Target: no new recurring project charges, not a promise of free
hardware, connectivity, domains or developer subscriptions. No billing access
was assumed. See [inventory](EXTERNAL_SERVICES.md) and [plan](PROJECT_PLAN_2026-10-28.md).

## D0. Establish actual cost and ownership (owner, 30-60 min)

Candidate status: no vendor or billing changes. Run the [aggregate inspection](supabase/inspect-free-readiness.sql)
as project owner in SQL Editor on the intended project and isolated restore.
Compare both outputs privately. Account count is not MAU; database bytes
are not billable egress. A true RLS flag is not a permissions test.
Missing RPC, disabled RLS or unmatched user links require investigation.
Record every unknown as a blocker, not zero:

| Evidence (private) | Source | Current disposition |
| --- | --- | --- |
| Invoices, renewals, organization projects, paid add-ons | Vendor billing consoles | Owner review required |
| Database, board totals, account links, RLS and RPC | SQL above | Not run on hosted database |
| Peak monthly users, storage, bandwidth and SMTP quota | Usage and mail dashboards | Unknown |
| Last successful backup, independent restore date and duration | Restore log | No database restore demonstrated |
| Inbox export, verified recipient, pending reports, forwarding rules | Modem and form dashboards | Pending |
| Public code and Pages repos, standard workflows | GitHub | No hosting change proposed |

Record vendor, owner, plan, renewal, actual invoice, 90-day peak usage and
other projects sharing each account in a private ledger. Check Modem, Linear
if connected, Web3Forms, Supabase organization and add-ons, outbound mail,
domain/DNS, GitHub, iCloud and developer tools. An older dashboard showed
Windigo Pro / Galaga Tribute. Verify the current project reference against
EXTERNAL_SERVICES.md. Do not downgrade a shared organization on this evidence.
No secrets, customer records, mailbox exports or invoices in Git.

## D1. Retire Modem first (G2, roughly half a day plus observation)

Candidate implemented, NOT deployed. Default copy mode sends nothing.
Set AURORA_FEEDBACK_EMAIL to a dedicated public alias for mail drafts.
Optionally set AURORA_FEEDBACK_FORM_KEY to a newly verified Web3Forms
public form key for direct delivery. Do not reuse the old Modem route.
Build settings are visible to players. A successful form response is not
proof of inbox delivery. Test both report types, missing key and fallback.
Live probe requires separate approval and AURORA_ALLOW_LIVE_FEEDBACK=yes.
Only opt-in build and stage go with player text; no automatic URL or logs.
Review the text manually before creating a GitHub issue. Keep existing
inbox until migration and observation are complete. The steps below are
cutover criteria, not a record of actions on external accounts.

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

## D2. Keep account identity and score history (G6.3, 1-2 days + observation)

Preferred: same Supabase project and endpoint, change plan only. No database
rewrite. [Free limits](https://supabase.com/pricing): 500 MB database,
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
