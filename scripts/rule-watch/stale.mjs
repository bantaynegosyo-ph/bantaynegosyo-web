// Weekly stale-data alarm. Lists every rule set in src/lib/rule-sources.js
// that was never verified or was last verified more than STALE_AFTER_DAYS ago,
// keeps one open issue up to date with that list, and closes it when the list
// is empty.
//
//   node scripts/rule-watch/stale.mjs            (needs GITHUB_TOKEN and GITHUB_REPOSITORY)
//   node scripts/rule-watch/stale.mjs --dry-run  (prints the issue instead)

import { RULE_SOURCES, STALE_AFTER_DAYS, checkRuleSources, findStaleSources } from '../../src/lib/rule-sources.js';
import { STALE_MARKER, buildStaleBody, githubClient, parseArgs, upsertMarkedIssue } from './lib.mjs';

const LABEL = 'stale-data';

const { dryRun } = parseArgs(process.argv.slice(2));
const today = new Date().toISOString().slice(0, 10);
const runUrl = process.env.GITHUB_RUN_ID
  ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
  : null;

const problems = checkRuleSources(RULE_SOURCES, today);
if (problems.length) {
  console.error(`src/lib/rule-sources.js has problems:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}

const stale = findStaleSources(today);
for (const s of stale) console.log(`stale: ${s.id}: ${s.reason}`);
if (!stale.length) console.log('Nothing is stale.');

const title = `Re-check ${stale.length} rule set${stale.length === 1 ? '' : 's'} against ${stale.length === 1 ? 'its' : 'their'} sources`;
const body = stale.length ? buildStaleBody({ stale, maxAgeDays: STALE_AFTER_DAYS, runUrl, today }) : null;

if (dryRun) {
  if (body) console.log(`\n--- ${title} ---\n${body}`);
} else {
  const gh = githubClient({ token: process.env.GITHUB_TOKEN, repo: process.env.GITHUB_REPOSITORY });
  if (body) await gh.ensureLabel(LABEL, 'c5def5', 'Rule data not verified in the last 6 months');
  const res = await upsertMarkedIssue(gh, {
    label: LABEL,
    marker: STALE_MARKER,
    title,
    body,
    closeComment: `Every rule set was verified within the last ${STALE_AFTER_DAYS} days as of ${today}. Closing.`,
  });
  if (res.action !== 'none') console.log(`Stale-data issue #${res.number} ${res.action}`);
}
