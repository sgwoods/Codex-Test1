// Reanalyse the archived observations only. Budget scores are lower bounds.
const assert = require('node:assert/strict');
const archive = require('../../reference-artifacts/analyses/persona-calibration-nov01/inertia-a8.json');

function compare({rows, panels}) {
  assert.equal(rows.length, 100);
  const result = {};
  for (const [name, summary] of Object.entries(panels)) {
    const group = rows.filter(r => r.persona + '/' + r.panel === name);
    const byArm = arm => {
      const runs = group.filter(r => r.arm === arm);
      const map = new Map(runs.map(r => [r.seed,r]));
      assert.equal(runs.length,10);
      assert.equal(map.size,10,'duplicate seed in ' + name);
      assert.equal(runs.reduce((n,r)=>n+r.destroyedShips,0),summary[arm].destroyedShips);
      return map;
    };
    const control = byArm('control');
    const candidate = byArm('candidate');
    const pairs = [...control].map(([seed,a]) => {
      const b = candidate.get(seed);
      assert.ok(b,'missing paired seed ' + seed);
      return {seed, scoreDelta:b.score-a.score, shipDelta:b.destroyedShips-a.destroyedShips,
        earlyDelta:b.earlyLosses-a.earlyLosses, limited:[a,b].some(r=>r.outcome==='time-limit')};
    });
    result[name] = {
      lowerScores:pairs.filter(p=>p.scoreDelta<0).map(p=>p.seed),
      newEarly:pairs.filter(p=>p.earlyDelta>0).map(p=>p.seed),
      moreShipsLost:pairs.filter(p=>p.shipDelta>0),
      fewerShipsLost:pairs.filter(p=>p.shipDelta<0),
      limitedPairs:pairs.filter(p=>p.limited).length
    };
  }
  return result;
}
if (require.main === module) console.log(JSON.stringify(compare(archive)));
module.exports = compare;
