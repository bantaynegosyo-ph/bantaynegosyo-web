// Weekly rule-change watch. Reads the official pages in feeds.json, keeps
// items that match a rule set's watch patterns in src/lib/rule-sources.js,
// drops items already reported in an earlier rule-watch issue, and opens one
// issue listing the rest for a person to review. It never edits a rule.
//
//   node scripts/rule-watch/watch.mjs            (needs GITHUB_TOKEN and GITHUB_REPOSITORY)
//   node scripts/rule-watch/watch.mjs --dry-run  (prints the issue instead)

import { readFile } from 'node:fs/promises';
import { RULE_SOURCES } from '../../src/lib/rule-sources.js';
import {
  HEALTH_MARKER,
  ITEM_MARKER,
  buildFindingsBody,
  buildHealthBody,
  compileWatchPatterns,
  extractMarkers,
  githubClient,
  itemKey,
  matchItem,
  parseArgs,
  readSource,
  upsertMarkedIssue,
} from './lib.mjs';

const LABEL = 'rule-watch';
const HEALTH_LABEL = 'rule-watch-health';
const MAX_ITEMS_PER_ISSUE = 60;

const { dryRun } = parseArgs(process.argv.slice(2));
const today = new Date().toISOString().slice(0, 10);
const runUrl = process.env.GITHUB_RUN_ID
  ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
  : null;

const feeds = JSON.parse(await readFile(new URL('./feeds.json', import.meta.url), 'utf8')).sources;
const compiled = compileWatchPatterns(RULE_SOURCES);

const results = await Promise.all(feeds.map((s) => readSource(s)));
const unhealthy = results.filter((r) => !r.ok);
for (const r of results) {
  console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.source.name}: ${r.items.length} items${r.problem ? ` (${r.problem})` : ''}`);
}

const gh = dryRun ? null : githubClient({ token: process.env.GITHUB_TOKEN, repo: process.env.GITHUB_REPOSITORY });

const alreadyReported = new Set();
if (gh) {
  for (const issue of await gh.listIssues(LABEL)) {
    for (const k of extractMarkers(issue.body, ITEM_MARKER)) alreadyReported.add(k);
  }
}

const findings = [];
const seenThisRun = new Set();
for (const r of results) {
  for (const item of r.items) {
    const key = itemKey(item);
    if (alreadyReported.has(key) || seenThisRun.has(key)) continue;
    const hits = matchItem(item, compiled);
    if (hits.length === 0) continue;
    seenThisRun.add(key);
    findings.push({ item, hits, key, source: r.source });
  }
}

const shown = findings.slice(0, MAX_ITEMS_PER_ISSUE);
const leftOver = findings.length - shown.length;
console.log(`${findings.length} new matching item(s)${leftOver ? `, ${leftOver} held for next week` : ''}.`);

if (shown.length) {
  let body = buildFindingsBody({ findings: shown, unhealthy, runUrl, today });
  if (leftOver) body += `\n\n${leftOver} more matching item(s) will be listed next week.`;
  const title = `Rule-change watch: ${shown.length} new item${shown.length === 1 ? '' : 's'} to review (${today})`;
  if (dryRun) {
    console.log(`\n--- ${title} ---\n${body}`);
  } else {
    await gh.ensureLabel(LABEL, 'd93f0b', 'Possible rule change found by the weekly watch');
    const issue = await gh.createIssue(title, body, [LABEL]);
    console.log(`Opened issue #${issue.number}`);
  }
}

// Source health has its own issue, so a broken source is not missed in a
// week with no findings, and it closes once every source works again.
const healthTitle = `Rule-change watch can't read ${unhealthy.length} source${unhealthy.length === 1 ? '' : 's'}`;
const healthBody = unhealthy.length ? buildHealthBody({ unhealthy, runUrl, today }) : null;
if (dryRun) {
  if (healthBody) console.log(`\n--- ${healthTitle} ---\n${healthBody}`);
} else {
  if (healthBody) await gh.ensureLabel(HEALTH_LABEL, 'fbca04', 'The rule-change watch cannot read a source');
  const res = await upsertMarkedIssue(gh, {
    label: HEALTH_LABEL,
    marker: HEALTH_MARKER,
    title: healthTitle,
    body: healthBody,
    closeComment: `Every source could be read on ${today}. Closing.`,
  });
  if (res.action !== 'none') console.log(`Source health issue #${res.number} ${res.action}`);
}

if (unhealthy.length === results.length) {
  console.error('No source could be read.');
  process.exitCode = 1;
}
