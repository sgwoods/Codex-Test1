# G1 offline test pilot

Baseline f4f64ac7a816484a13bd85067a39f5b91a8fc564, codex/pilot-efficiency,
private-artifacts/worktrees/efficiency. Node v26.15.1, Darwin arm64.
From checkout root: `nice -n 15 node tools/pilot-efficiency/benchmark.mjs`.
Check stderr: nice can continue even when setpriority is denied.

Six fixed read-only fixture files listed in benchmark.mjs. One Node coordinator,
one or two simultaneous isolated test processes, 10 s test timeout. No browser,
network, model, build, pipeline or release. One warmup per mode, then four
pairs alternating which mode starts. Wall milliseconds include child startup
and event collection, exclude coordinator startup and final output comparison.

| Pair | First | Serial ms | Two ms |
| --- | --- | ---: | ---: |
| 1 | serial | 352.51 | 214.02 |
| 2 | two | 332.51 | 199.14 |
| 3 | serial | 301.73 | 172.35 |
| 4 | two | 322.14 | 178.30 |

Low-priority medians 327.33 vs 188.72 ms: 1.73x, 42.34% less wall time.
All ten passes matched exactly: 96 passing tests each, all files present,
no skips or TODOs. Sorted JSON rows [basename, test name, event type],
LF joined without trailing newline, SHA-256:
`c5dcf7e7320353460ab76757ca3fce0d45359c4f3497110a2e7eacccad47918c`.
This compares test outcomes, not logs or gameplay state.

Initial sandbox trial (priority adjustment denied) matched the same digest.
Same pair order, serial ms 310.72/326.49/330.29/383.03, two ms
163.38/159.09/361.10/251.00. Medians 328.39/207.19 ms, 1.58x.
One pair regressed. Small samples during backup; background load and backup
impact unmeasured. Repeat after backup before changing defaults. Evidence
only for these fixtures, not shared writers or browser capacity.
