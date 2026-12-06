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

const oneLine = (v) => String(v ?? '').replace(/[\r\n]+/g, ' ').trim();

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
      String(d.details ?? '').trim() || '(empty)',
      '',
      `Submission ${payload?.id ?? ''} received ${payload?.created_at ?? ''}.`,
      'It is deleted automatically after 365 days. Delete this email when you are done with the lead.',
    ].join('\n'),
    replyTo: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(oneLine(d.email)) ? oneLine(d.email) : undefined,
  };
}
