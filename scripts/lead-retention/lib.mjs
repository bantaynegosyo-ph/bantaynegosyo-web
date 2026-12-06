// Lead retention: deletes Netlify form submissions older than the retention
// period in the privacy notice. Used by the weekly scheduled function
// (netlify/functions/lead-retention.mjs) and the CLI (purge.mjs).
// API: https://open-api.netlify.com/#tag/submission
export const DAY_MS = 24 * 60 * 60 * 1000;
const API = 'https://api.netlify.com/api/v1';

// Submissions created more than `days` days before `now`.
export function expired(submissions, days, now = Date.now()) {
  return submissions.filter((s) => {
    const t = Date.parse(s.created_at);
    return Number.isFinite(t) && now - t > days * DAY_MS;
  });
}

// The rel="next" URL from a Link header, or null.
export function nextLink(header) {
  for (const part of String(header ?? '').split(',')) {
    const m = part.match(/<([^>]+)>\s*;\s*rel="?next"?/);
    if (m) return m[1];
  }
  return null;
}

// Only the named form's submissions are ever touched, so other forms on the
// site keep their own retention.
export async function purgeExpired({
  token,
  siteId,
  days,
  formName = 'lead',
  dryRun = false,
  log = console.log,
  fetchImpl = fetch,
}) {
  const headers = { Authorization: `Bearer ${token}` };

  async function listAll(firstUrl) {
    const all = [];
    let url = firstUrl;
    while (url) {
      const res = await fetchImpl(url, { headers });
      if (!res.ok) throw new Error(`GET ${url.replace(API, '')} failed: HTTP ${res.status}`);
      all.push(...(await res.json()));
      url = nextLink(res.headers.get('link'));
    }
    return all;
  }

  const forms = await listAll(`${API}/sites/${siteId}/forms`);
  const form = forms.find((f) => f.name === formName);
  if (!form) {
    log(`No "${formName}" form on this site, nothing to do.`);
    return { checked: 0, expired: 0, deleted: 0, failed: 0 };
  }
  const base = `${API}/forms/${form.id}/submissions?per_page=100`;
  // A submission can show up in both lists if it is marked spam mid-run.
  const byId = new Map();
  for (const sub of [...(await listAll(base)), ...(await listAll(`${base}&state=spam`))]) byId.set(sub.id, sub);
  const submissions = [...byId.values()];
  const old = expired(submissions, days);
  log(`"${formName}": ${submissions.length} submission(s) checked, ${old.length} older than ${days} days.`);

  let deleted = 0;
  let failed = 0;
  for (const s of old) {
    if (dryRun) {
      log(`Would delete ${s.id} (${s.created_at})`);
      continue;
    }
    const res = await fetchImpl(`${API}/submissions/${s.id}`, { method: 'DELETE', headers });
    if (res.ok) deleted++;
    else {
      failed++;
      log(`Could not delete ${s.id}: HTTP ${res.status}`);
    }
  }
  if (!dryRun) log(`Deleted ${deleted}, failed ${failed}.`);
  return { checked: submissions.length, expired: old.length, deleted, failed };
}
