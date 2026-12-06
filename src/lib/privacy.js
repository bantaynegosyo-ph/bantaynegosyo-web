// Privacy settings for the lead form. No imports, so the build config and
// the retention script can read them under plain Node.

// Who is responsible for the leads (the personal information controller under
// RA 10173) and where people send privacy requests. Replace both placeholders
// before launch; `npm run build` warns while either is still a placeholder.
export const PRIVACY = {
  controller: '[ORGANIZATION NAME]',
  email: '[privacy@your-domain.ph]',
};
export const privacyPlaceholders = (privacy = PRIVACY) =>
  Object.entries(privacy)
    .filter(([, v]) => /^\[.*\]$/.test(v))
    .map(([k]) => k);

// Submissions on Netlify are deleted after this many days
// (scripts/lead-retention/purge.mjs, run weekly by GitHub Actions).
export const SERVER_RETENTION_DAYS = 365;
// Contact details the person chose to remember, and the "already sent" marks,
// are dropped from this browser after this many days.
export const DEVICE_RETENTION_DAYS = 90;
export const CONTACT_KEY = 'bn_v2_contact';
export const SENT_KEY = 'bn_v2_leads_sent';
