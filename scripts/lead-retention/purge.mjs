// Runs the lead retention purge by hand (the same job the weekly Netlify
// function runs):
//   NETLIFY_AUTH_TOKEN=... NETLIFY_SITE_ID=... node scripts/lead-retention/purge.mjs [--dry-run]
import { SERVER_RETENTION_DAYS } from '../../src/lib/privacy.js';
import { purgeExpired } from './lib.mjs';

const { NETLIFY_AUTH_TOKEN: token, NETLIFY_SITE_ID: siteId } = process.env;
if (!token || !siteId) {
  console.error('Set NETLIFY_AUTH_TOKEN and NETLIFY_SITE_ID.');
  process.exit(1);
}
const result = await purgeExpired({ token, siteId, days: SERVER_RETENTION_DAYS, dryRun: process.argv.includes('--dry-run') });
if (result.failed) process.exit(1);
