# Step 4 regression targets

Run `node tools/testing/a8-pairs.js` and `node --test tools/testing/a8-pairs.test.js`.
These are 50 archived pairs in the rejected A8 panel at
[inertia-a8.json](../../reference-artifacts/analyses/persona-calibration-nov01/inertia-a8.json).
They are independent of the synthetic movement grid. Deltas are candidate minus
control at the observed stopping time. A time limit leaves final scores unknown.

Professional lost more ships on 91003 (+2, score -163520) and 91007 (+3,
score -94490). Gains on 91004 and 91006 offset three losses. Seven scores
fell despite the higher median. All ten pairs hit the budget. Begin diagnosis
at the first divergent action on these two seeds and retain the gains as controls.
Beginner had more early losses on 91003 and 91010. Intermediate scored higher
in all ten runs while aggregate ship losses rose by two.

For the next experiment use measured recent timing only, move hazard bodies
through the braking window, and compare axes at each tick before the first
loss. Check both Watch and Rival handoffs and capture transitions. Keep the
existing acceptance criteria and run all tiers before considering migration.
Use fresh independent seeds for confirmation after this diagnostic selection.
