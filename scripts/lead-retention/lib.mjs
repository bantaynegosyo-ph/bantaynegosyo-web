// Pure helpers for the lead retention job, kept apart so they can be tested.
export const DAY_MS = 24 * 60 * 60 * 1000;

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
