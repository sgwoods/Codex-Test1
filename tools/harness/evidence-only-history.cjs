const {isDeepStrictEqual} = require('node:util');

const reports = new Set([
  'ACTIVE_WORK.md', 'docs/qual143.md', 'CHALLENGE_SETPIECE_CONTRACTS.md',
  'CONFORMANCE_ECONOMICS.md', 'RELEASE_CONFORMANCE_DASHBOARD.md',
  'SECURITY_ISSUES_RESOLUTION_PLAN.md'
]);
const analyses = new Set([
  'application-artifact-conformance','challenge-motion-primitives',
  'challenge-movement-grammar','challenge-setpiece-contracts',
  'challenge-trajectory-controls','code-review','conformance-economics',
  'release-conformance-dashboard','security-release-review'
]);
const stamped = new Set([
  'reference-artifacts/ingestion/challenge-motion-primitives/aurora-0.1.json',
  'reference-artifacts/ingestion/challenge-stage-movement-grammar/aurora-first-five-0.1.json'
]);

// Only extend the ordinary freshness window over a bounded mainline diff.
function evidenceOnly(git, hash) {
  if (!/^[a-f0-9]{7,40}$/.test(hash)) return false;
  try {
    const base = git(['rev-parse','--verify',hash+'^{commit}']);
    if (!git(['rev-list','--first-parent','--max-count=32','HEAD']).split('\n').includes(base)) return false;
    const paths = git(['diff','--no-renames','--name-only','-z',base,'HEAD','--']);
    return paths.split('\0').filter(Boolean).every(file => {
      if (reports.has(file)) return true;
      if (file.startsWith('reference-artifacts/analyses/') && analyses.has(file.split('/')[2]))
        return /\.(json|md|svg)$/.test(file);
      if (!stamped.has(file)) return false;
      function payload(ref) {
        const {generatedAt,commit,branch,...data} = JSON.parse(git(['show',ref+':'+file]));
        return data;
      }
      return isDeepStrictEqual(payload(base),payload('HEAD'));
    });
  } catch {
    return false;
  }
}
module.exports = {evidenceOnly};
