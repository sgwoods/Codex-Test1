# C2 | Guardians paired holdout

Jan 1 2027, baseline 56eae87f (#293). Run from root:
`node tools/replay-probe/holdout.js --check`. The first pass measured
outcomes; a second pass also captured the first differing input. Seeds
82001-82005, three stages, 60 Hz, 43200 ticks per career. No capped rows.
Source hashes, per-run counters and terminal reasons are in holdout.json.

| Controller | Median points | Clears / 5 |
| --- | ---: | ---: |
| Novice | 1690 | 0 |
| Advanced | 1990 | 0 |
| Expert | 8060 | 5 |
| Professional | 1810 | 0 |
| Professional with Expert safeLane settings | 7330 | 5 |

All stock Professional losses occurred on stage 1. First different resolved
input on all pairs: zero-based tick 5, 000 vs 100 (left/right/fire).
This is an input difference, not a demonstrated cause of death. The ladder
overrides only safeLane-prefixed settings inside the VM. Candidate scores
beat stock on every seed but beat Expert only once. Do not ship as a
stronger Professional on this evidence. Next compare threat and movement
before first life loss, then validate the candidate in Watch. Guardians has
no Rival mode. These results are not Aurora scores or human feasibility tests.
