// Weekly: deletes raw wait-time reports older than 24 months, as the privacy
// notice promises. Published totals only ever use the last 12 months.
import { getDatabase } from '@netlify/database';

export default async () => {
  const db = getDatabase();
  await db.sql`DELETE FROM wait_reports WHERE created_at < NOW() - INTERVAL '24 months'`;
};

export const config = { schedule: '@weekly' };
