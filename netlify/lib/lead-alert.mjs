// Helpers for the Netlify functions. Kept outside netlify/functions, where
// every file would be deployed as a function of its own.
// Builds the "new lead" alert email from a Netlify form submission payload.
const LINES = [
  ['Name', 'name'],
  ['Mobile', 'mobile'],
  ['Email', 'email'],
  ['Reach by', 'contactVia'],
  ['City', 'city'],
  ['Check', 'check'],
  ['Result', 'outcome'],
  ['Consent', 'consent'],
  ['Consent given at', 'consentAt'],
  ['Consent version', 'consentVersion'],
];

// Server-side check of a "lead" submission. Browser checks can be skipped by
// posting to the form directly, so the function re-checks before alerting.
// Returns a list of problems; empty means the submission is acceptable.
// Matches MAX_LENGTH in src/lib/lead.js, with room for the short fields.
const MAX = { name: 100, mobile: 20, email: 254, city: 100, details: 3000, check: 100, outcome: 200, page: 100 };
const PH_MOBILE = /^(\+?63|0)9\d{9}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function submissionProblems(data = {}) {
  const problems = [];
  const mobile = String(data.mobile ?? '').replace(/[\s()-]/g, '');
  const email = String(data.email ?? '').trim();
  if (data.consent !== 'yes') problems.push('no consent');
  if (!String(data.name ?? '').trim()) problems.push('no name');
  if (!mobile && !email) problems.push('no contact');
  if (mobile && !PH_MOBILE.test(mobile)) problems.push('bad mobile');
  if (email && !EMAIL.test(email)) problems.push('bad email');
  if (String(data['bot-field'] ?? '')) problems.push('honeypot filled');
  if (!String(data.consentVersion ?? '').trim()) problems.push('no consent version');
  if (!Number.isFinite(Date.parse(data.consentAt))) problems.push('no consent time');
  for (const [key, max] of Object.entries(MAX)) {
    if (String(data[key] ?? '').length > max) problems.push(`${key} too long`);
  }
  return problems;
}

// One line, no control characters, at most 200 characters.
const oneLine = (v) =>
  String(v ?? '')
    // oxlint-disable-next-line no-control-regex -- stripping control characters is the point
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .trim()
    .slice(0, 200);

export function leadAlert(payload) {
  const d = payload?.data ?? {};
  const name = oneLine(d.name).slice(0, 60) || 'Someone';
  const lines = LINES.filter(([, k]) => oneLine(d[k])).map(([label, k]) => `${label}: ${oneLine(d[k])}`);
  return {
    subject: `New lead: ${name}${d.check ? ` (${oneLine(d.check)})` : ''}`,
    text: [
      ...lines,
      '',
      'About their case:',
      String(d.details ?? '').replace(/[^\S\n]+/g, ' ').trim().slice(0, 3000) || '(empty)',
      '',
      `Submission ${payload?.id ?? ''} received ${payload?.created_at ?? ''}.`,
      'It is deleted automatically after 365 days. Delete this email when you are done with the lead.',
    ].join('\n'),
    replyTo: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(oneLine(d.email)) ? oneLine(d.email) : undefined,
  };
}
