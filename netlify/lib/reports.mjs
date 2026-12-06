// Pure logic for anonymous wait-time reports: checking what a visitor sends,
// and turning stored reports into the totals the site may publish. No
// database or network code here, so it can be unit tested.

import {
  REPORT_AGENCIES,
  REPORT_COMPLEXITIES,
  REPORT_CONSENT_VERSION,
  REPORT_MAX_AGE_DAYS,
  REPORT_MIN_CONFIRMED,
  REPORT_MIN_FINISHED,
  REPORT_OUTCOMES,
  REPORT_PLACES,
  REPORT_SERVICES,
  REPORT_WINDOW_DAYS,
} from '../../src/lib/report-options.js';
import { calculateWorkingDaysElapsed } from '../../src/lib/engine.js';

const ISO = /^\d{4}-\d{2}-\d{2}$/;

const isDate = (v) => typeof v === 'string' && ISO.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));

function daysBetween(fromIso, toIso) {
  return Math.round((Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`)) / 86400000);
}

// Returns { ok: true, value } with only the allowed fields, or { ok: false, error }.
export function checkStart(body, todayIso) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'bad_request' };
  if (body.website) return { ok: false, error: 'spam' }; // honeypot field, hidden from people
  if (body.consent !== true) return { ok: false, error: 'consent_required' };
  if (body.consentVersion !== REPORT_CONSENT_VERSION) return { ok: false, error: 'consent_outdated' };
  const { agency, place, service, complexity, submittedOn } = body;
  if (!(agency in REPORT_AGENCIES)) return { ok: false, error: 'agency' };
  if (!REPORT_PLACES.some((p) => p.id === place)) return { ok: false, error: 'place' };
  if (!REPORT_SERVICES[agency].some((s) => s.id === service)) return { ok: false, error: 'service' };
  if (!REPORT_COMPLEXITIES.includes(complexity)) return { ok: false, error: 'complexity' };
  if (!isDate(submittedOn)) return { ok: false, error: 'date' };
  if (submittedOn > todayIso) return { ok: false, error: 'date_future' };
  if (daysBetween(submittedOn, todayIso) > REPORT_MAX_AGE_DAYS) return { ok: false, error: 'date_too_old' };
  return { ok: true, value: { agency, place, service, complexity, submittedOn, consentVersion: REPORT_CONSENT_VERSION } };
}

// Checks a follow-up answer against the stored report.
export function checkFinish(body, report, todayIso) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'bad_request' };
  const { outcome } = body;
  if (!REPORT_OUTCOMES.includes(outcome)) return { ok: false, error: 'outcome' };
  if (outcome === 'released') {
    const { releasedOn } = body;
    if (!isDate(releasedOn)) return { ok: false, error: 'date' };
    if (releasedOn > todayIso) return { ok: false, error: 'date_future' };
    if (releasedOn < report.submittedOn) return { ok: false, error: 'date_before_submission' };
    if (daysBetween(report.submittedOn, releasedOn) > 365) return { ok: false, error: 'date_too_late' };
    return { ok: true, value: { status: 'released', releasedOn } };
  }
  if (outcome === 'more_docs') {
    const { newSubmittedOn } = body;
    if (!isDate(newSubmittedOn)) return { ok: false, error: 'date' };
    if (newSubmittedOn > todayIso) return { ok: false, error: 'date_future' };
    if (newSubmittedOn < report.submittedOn) return { ok: false, error: 'date_before_submission' };
    return { ok: true, value: { status: 'waiting', submittedOn: newSubmittedOn, restarted: true } };
  }
  if (outcome === 'denied') return { ok: true, value: { status: 'denied' } };
  return { ok: true, value: { status: 'waiting' } };
}

function percentile(sorted, p) {
  if (!sorted.length) return null;
  const i = (sorted.length - 1) * p;
  const lo = Math.floor(i);
  const hi = Math.ceil(i);
  return Math.round(sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo));
}

// Totals that are safe to publish. rows: { agency, place, service, status,
// submittedOn, releasedOn, confirmed, createdAt } for every stored report.
export function summarize(rows, todayIso) {
  const groups = new Map();
  let recent = 0;
  for (const r of rows) {
    if (daysBetween(r.submittedOn, todayIso) > REPORT_WINDOW_DAYS) continue;
    recent++;
    const key = `${r.agency}|${r.place}|${r.service}`;
    const g = groups.get(key) ?? { agency: r.agency, place: r.place, service: r.service, reports: 0, finished: 0, confirmed: 0, days: [] };
    g.reports++;
    if (r.status === 'released' && r.releasedOn) {
      g.finished++;
      if (r.confirmed) g.confirmed++;
      g.days.push(calculateWorkingDaysElapsed(r.submittedOn, r.releasedOn));
    }
    groups.set(key, g);
  }

  const offices = [...groups.values()]
    .map(({ days, ...g }) => {
      const publish = g.finished >= REPORT_MIN_FINISHED && g.confirmed >= REPORT_MIN_CONFIRMED;
      const sorted = [...days].sort((a, b) => a - b);
      return {
        ...g,
        finishedNeeded: Math.max(0, REPORT_MIN_FINISHED - g.finished),
        confirmedNeeded: Math.max(0, REPORT_MIN_CONFIRMED - g.confirmed),
        figure: publish
          ? { medianWorkingDays: percentile(sorted, 0.5), p25: percentile(sorted, 0.25), p75: percentile(sorted, 0.75) }
          : null,
      };
    })
    .sort((a, b) => b.reports - a.reports);

  return { totalReports: recent, offices };
}
