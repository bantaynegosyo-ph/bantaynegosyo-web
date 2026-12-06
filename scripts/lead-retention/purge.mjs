// Deletes Netlify form submissions older than SERVER_RETENTION_DAYS, so leads
// are not kept longer than the privacy notice says. Both verified and spam
// submissions are checked.
//
//   NETLIFY_AUTH_TOKEN=... NETLIFY_SITE_ID=... node scripts/lead-retention/purge.mjs [--dry-run]
//
// API: https://open-api.netlify.com/#tag/submission
import { SERVER_RETENTION_DAYS } from '../../src/lib/privacy.js';
import { expired, nextLink } from './lib.mjs';

const API = 'https://api.netlify.com/api/v1';
const dryRun = process.argv.includes('--dry-run');
const { NETLIFY_AUTH_TOKEN: token, NETLIFY_SITE_ID: siteId } = process.env;

if (!token || !siteId) {
  console.error('Set NETLIFY_AUTH_TOKEN and NETLIFY_SITE_ID.');
  process.exit(1);
}

const headers = { Authorization: `Bearer ${token}` };

async function listAll(state) {
  const all = [];
  let url = `${API}/sites/${siteId}/submissions?per_page=100${state ? `&state=${state}` : ''}`;
  while (url) {
    const res = await fetch(url, { headers });
    if (!res.ok) throw new Error(`GET ${url}: HTTP ${res.status}`);
    all.push(...(await res.json()));
    url = nextLink(res.headers.get('link'));
  }
  return all;
}

const submissions = [...(await listAll()), ...(await listAll('spam'))];
const old = expired(submissions, SERVER_RETENTION_DAYS);
console.log(`${submissions.length} submission(s) checked, ${old.length} older than ${SERVER_RETENTION_DAYS} days.`);

let failed = 0;
for (const s of old) {
  if (dryRun) {
    console.log(`Would delete ${s.id} (${s.created_at})`);
    continue;
  }
  const res = await fetch(`${API}/submissions/${s.id}`, { method: 'DELETE', headers });
  if (res.ok) console.log(`Deleted ${s.id} (${s.created_at})`);
  else {
    failed++;
    console.error(`Could not delete ${s.id}: HTTP ${res.status}`);
  }
}
if (failed) process.exit(1);
