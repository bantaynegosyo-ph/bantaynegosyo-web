// Deletes what the wait-time report notice says we delete:
// - raw reports 24 months after the date requirements were last handed in
//   (submitted_on, which moves forward when more documents were asked for);
// - daily rate-limit rows (salted IP hashes) older than two days.
// Returns the number of rows deleted from each table.
import { REPORT_LIMIT_RETENTION_DAYS, REPORT_RETENTION_MONTHS } from '../../src/lib/report-options.js';

export async function purgeWaitReports(db) {
  const reports = await db.sql`
    DELETE FROM wait_reports
    WHERE submitted_on < CURRENT_DATE - make_interval(months => ${REPORT_RETENTION_MONTHS})
    RETURNING 1`;
  const limits = await db.sql`
    DELETE FROM wait_report_limits
    WHERE day < CURRENT_DATE - ${REPORT_LIMIT_RETENTION_DAYS}::int
    RETURNING 1`;
  return { reports: reports.length, limits: limits.length };
}
