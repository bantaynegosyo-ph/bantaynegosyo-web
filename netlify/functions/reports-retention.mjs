// Weekly: deletes raw wait-time reports 24 months after the date requirements
// were last handed in, and rate-limit rows older than two days, as the privacy
// notice promises. Logs the counts; a failure is logged and makes the run fail,
// so it shows in the function logs.
import { getDatabase } from '@netlify/database';
import { purgeWaitReports } from '../lib/reports-retention.mjs';

export default async () => {
  try {
    const deleted = await purgeWaitReports(getDatabase());
    console.log(`wait-report retention: deleted ${deleted.reports} reports, ${deleted.limits} rate-limit rows`);
  } catch (e) {
    console.error('wait-report retention FAILED:', e);
    throw e;
  }
};

export const config = { schedule: '@weekly' };
