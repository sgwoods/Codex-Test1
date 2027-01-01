# C1.4 Aurora Commander Slack

For the approved recovery add files:read to Bot Token Scopes and reinstall.
The scope covers files accessible to the bot; the utility narrows this to
nine file IDs from the channel in the pinned Dec 30 snapshot (nine distinct files).
Run node tools/slack/recover.cjs /absolute/path/to/windigo.zip to inventory,
then append --recover for private retrieval. Each attempt creates a new
~/Library/Application Support/Aurora/recovery-* directory. Compare receipt.jsonl
ref hashes with the supplement, verify file hashes and seal separately before
counting as backed up. Keep HTML inert. Never commit originals or receipts.
Remove files:read after recovery and verify revocation before retiring access.

Use https://api.slack.com/apps > Create New App > From a manifest.
Choose Inovia, paste manifest.json in JSON mode, review scopes and install.
The manifest assumes a public channel. For private use groups:read and
groups:history instead of channels:read and channels:history. Add chat:write
separately for approved posting only. No inbound events, user tokens or public
posting scope. Invite only to #cto-galaga-game via /invite @Aurora Commander.
Workspace approval may be required. Membership limits history, not the
metadata visible with channels:read. The local checker pins ID and name.

From this checkout on a Mac with Swift and Node 22+, copy the Bot User OAuth
Token from OAuth & Permissions into the hidden terminal prompt, never chat,
Git, an argument or a shared file. Clear clipboard afterwards.

    swift tools/slack/setup.swift
    node tools/slack/check.cjs daily
    node tools/slack/check.cjs weekly

For a past cutoff use `node tools/slack/check.cjs daily --end 2026-12-31`.
Weekly cutoffs must be Mondays. This only reads history; it never reposts.

Allow the expected Keychain read if prompted. Repeat enrollment on a new
Mac; rotate using Keychain Access (Aurora Commander Slack). Do not reuse
News Pipeline credentials. No scheduler changes. No posting code enabled.

The checker counts history entries in the Toronto digest interval and bot
text matching Codex-Test1 Daily (also Codex-Test1: last 24 hours) or Weekly from cutoff through the earlier
of now and one hour later. It does not fetch full threads, identify the
sender conclusively or match all rich blocks. A zero is not proof of a
missed post. Review discrepancies in Slack; never forward private drafts.
Test offline: node --test tools/slack/*.test.cjs

The private runner creates daily and Monday .slack.txt previews for active
windows only. No raw titles or messages. Run node tools/slack/deliver.cjs
daily (or weekly) for the latest preview and SHA-256. Review the exact text,
especially inferred themes, and obtain authorization before appending
--approved SHA256 with that digest. A hash pins content, not permission.
During parallel operation do not duplicate Modem posts. Never schedule the
sender. Preserve .reserved and .verified alongside drafts on machine transfer.
An unverified reservation requires manual Slack reconciliation, not retry.
Review private feedback themes separately on Monday. No email is sent.

Designate one sending Mac only. The restore Mac is not a sender. Before
failover, stop sending on the original host, transfer private receipts and
reconcile with Slack. Before reserving, the sender checks the channel from
cutoff for the same dated title and stops on incomplete history. This cannot
prevent simultaneous sends on two machines. Neither a rehearsal nor a
successful history check authorizes posting.
