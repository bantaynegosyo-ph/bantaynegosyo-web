// Daily holiday check. Fetches BetterGov.ph's holiday list, compares it with
// src/lib/ph-holidays.json and, when they differ, rewrites our file and writes
// a pull request description. The workflow opens the pull request.
//
//   node scripts/holiday-sync/sync.mjs [--upstream-file path] [--body-out path]
//
// Exit 0 with "changed=true|false" in $GITHUB_OUTPUT (when set). Any parse or
// sanity failure exits 1, so a format change upstream shows up as a failed run.

import { createHash } from 'node:crypto';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkUpstream, manilaYear, mergeHolidays, parseUpstream, prBody } from './lib.mjs';

const UPSTREAM_RAW = 'https://raw.githubusercontent.com/bettergovph/bettergov/main/src/data/holidays.ts';
const UPSTREAM_URL = 'https://github.com/bettergovph/bettergov/blob/main/src/data/holidays.ts';
const OURS = fileURLToPath(new URL('../../src/lib/ph-holidays.json', import.meta.url));

function arg(name) {
  const i = process.argv.indexOf(name);
  return i === -1 ? null : process.argv[i + 1];
}

async function loadUpstream() {
  const file = arg('--upstream-file');
  if (file) return readFileSync(file, 'utf8');
  const res = await fetch(UPSTREAM_RAW, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`Fetching ${UPSTREAM_RAW} failed: HTTP ${res.status}`);
  const text = await res.text();
  if (text.length > 1_000_000) throw new Error('Upstream holiday file is unexpectedly large');
  return text;
}

function output(key, value) {
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${value}\n`);
  console.log(`${key}=${value}`);
}

const fromYear = Number(arg('--from-year')) || manilaYear();
const upstream = parseUpstream(await loadUpstream());
const problems = checkUpstream(upstream.days, fromYear);
if (problems.length) {
  console.error('BetterGov.ph holiday list failed sanity checks, nothing changed:');
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}

const ours = JSON.parse(readFileSync(OURS, 'utf8'));
const result = mergeHolidays(ours.days, upstream.days, fromYear);

if (!result.added.length && !result.removed.length) {
  console.log(`Holiday lists match for ${fromYear} onward.`);
  if (result.oursOnlyYears.length) console.log(`BetterGov.ph has no list yet for ${result.oursOnlyYears.join(', ')}.`);
  output('changed', 'false');
  process.exit(0);
}

const json = JSON.stringify({ ...ours, days: result.merged }, null, 2) + '\n';
writeFileSync(OURS, json);
const signature = createHash('sha256').update(json).digest('hex').slice(0, 16);

const body = `${prBody({ ...result, verifiedOn: upstream.verifiedOn, sources: upstream.sources, upstreamUrl: UPSTREAM_URL })}\n<!-- holiday-sync:${signature} -->\n`;
writeFileSync(arg('--body-out') ?? 'holiday-sync-pr.md', body);
console.log(body);
output('changed', 'true');
output('signature', signature);
output('summary', `${result.added.length} added, ${result.removed.length} removed`);
