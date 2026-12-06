// Weekly: deletes lead form submissions older than SERVER_RETENTION_DAYS, so
// the privacy notice's "deleted automatically" holds. Needs the environment
// variable NETLIFY_AUTH_TOKEN (a Netlify personal access token, kept secret).
import { SERVER_RETENTION_DAYS } from '../../src/lib/privacy.js';
import { purgeExpired } from '../../scripts/lead-retention/lib.mjs';

export default async (_req, context) => {
  const token = process.env.NETLIFY_AUTH_TOKEN;
  const siteId = context?.site?.id ?? process.env.SITE_ID;
  if (!token || !siteId) {
    console.warn('lead-retention: NETLIFY_AUTH_TOKEN is not set, nothing deleted.');
    return;
  }
  try {
    const r = await purgeExpired({ token, siteId, days: SERVER_RETENTION_DAYS });
    if (r.failed) console.error(`lead-retention: ${r.failed} deletion(s) failed.`);
  } catch (err) {
    console.error(`lead-retention: ${err.message}`);
  }
};

export const config = { schedule: '@weekly' };
