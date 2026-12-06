// The browser side of anonymous wait-time reports: talks to /api/reports and
// remembers, on this device only, the reports this visitor started (with the
// secret token that lets only them finish it).
import { REPORT_AGENCIES } from './report-options.js';

export const MY_REPORTS_KEY = 'bn_wait_reports';
export const CONSENT_VERSION = '2026-12-07';

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export function normalizeMyReports(saved) {
  if (!Array.isArray(saved)) return [];
  return saved.filter(
    (r) =>
      isPlainObject(r) &&
      typeof r.id === 'string' &&
      typeof r.token === 'string' &&
      r.agency in REPORT_AGENCIES &&
      typeof r.submittedOn === 'string'
  );
}

async function post(body) {
  const res = await fetch('/api/reports', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || `HTTP ${res.status}`), { code: data.error });
  return data;
}

export function startReport({ agency, place, service, complexity, submittedOn, website = '' }) {
  return post({ action: 'start', consent: true, agency, place, service, complexity, submittedOn, website });
}

export function finishReport(report, answer) {
  return post({ action: 'finish', id: report.id, token: report.token, ...answer });
}

export async function fetchReportTotals() {
  const res = await fetch('/api/reports', { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

// Reports still waiting whose legal deadline has passed and that were not
// asked about in the last 7 days: these get a "Did you get it?" prompt.
export function reportsToFollowUp(myReports, todayIso) {
  return myReports.filter((r) => {
    if (r.status !== 'waiting') return false;
    if (r.deadline && todayIso <= r.deadline) return false;
    if (r.askedOn) {
      const days = (Date.parse(todayIso) - Date.parse(r.askedOn)) / 86400000;
      if (days < 7) return false;
    }
    return true;
  });
}

export const errorMessage = (code) =>
  ({
    rate_limited: 'Too many reports from this connection today. Please try again tomorrow.',
    date_future: 'That date is in the future. Please check it.',
    date_before_submission: 'That date is before you handed in your requirements.',
    date_too_old: 'We only collect reports for requirements handed in within the last 18 months.',
  })[code] || 'We could not send this right now. Please try again later.';
