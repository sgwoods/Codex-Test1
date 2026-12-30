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
      const [, , family, entry] = file.split('/');
      const analysis = file.startsWith('reference-artifacts/analyses/') && analyses.has(family);
      // Dated snapshots and review receipts are not live conformance inputs.
      if (analysis && (/^\d{4}-\d{2}-\d{2}/.test(entry) ||
          family === 'code-review' || family === 'security-release-review'))
        return /\.(json|md|svg)$/.test(file);
      if (!stamped.has(file) && !(analysis && entry === 'latest.json')) return false;
      function payload(ref) {
        const value = JSON.parse(git(['show',ref+':'+file]));
        if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid report');
        const {generatedAt,commit,branch,...data} = value;
        return data;
      }
      return isDeepStrictEqual(payload(base),payload('HEAD'));
    });
  } catch {
    return false;
  }
}
module.exports = {evidenceOnly};
