# C2 Guardians | Professional Watch comparison

Baseline 165fed91, Node VM, Jan 1 2027. From root run
`node tools/replay-probe/pro-watch.js --check`, then repeat with
`--pursuit` and `--confirm` respectively. See pro-watch.json, pursuit.json
and confirm.json for source hashes and per-career results. Three stages,
60 Hz, cap 43200 ticks. No changes to game rules or public controller.

83001-5: before the first stock loss, three runs had a shot within 1 px
horizontally and 8-9 px above the player. The other two had a dive within
8 px horizontally and 11 vertically. Offsets are rounded, nearest by
distance, not confirmed collision attribution. Stock Professional lacks
Expert's predictive lane selection. Enabling it and allowing urgent fire
cleared five but beat Expert on points once. Not an isolated ablation.

84001-5: also prioritize diving targets and defer formation flagships while
more than ten enemies remain. Frozen at 8590e6a0 before 85001-5 confirmation.
Across these ten paired seeds, stock Professional cleared 0 (median 2370),
Expert 8 (7740), candidate 10 (7765). Candidate beat Expert on points 3/5
in each cohort. No timeouts. Candidate and Expert score separation is weak.

All 15 candidate Watch runs matched direct simulation on per-tick axis,
fire, player X, score, lives and stage digest, first loss and outcome.
Watch used the real adapter with right held, shell/event/audio stubs, not
a browser or full state/RNG comparison. No Guardians P2. Hold gameplay:
compare both candidates on identical seeds, test browser Watch and extend
paired samples before asking for approval. No inference about Aurora scores.
