# C1.4 Aurora Commander Slack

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

Allow the expected Keychain read if prompted. Repeat enrollment on a new
Mac; rotate using Keychain Access (Aurora Commander Slack). Do not reuse
News Pipeline credentials. No scheduler changes. No posting code enabled.

The checker counts history entries in the Toronto digest interval and bot
text matching Codex-Test1 Daily or Weekly from cutoff through the earlier
of now and one hour later. It does not fetch full threads, identify the
sender conclusively or match all rich blocks. A zero is not proof of a
missed post. Review discrepancies in Slack; never forward private drafts.
Test offline: node --test tools/slack/check.test.cjs
