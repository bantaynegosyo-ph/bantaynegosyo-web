import { describe, expect, it } from 'vitest';
import { checkFinish, checkStart, summarize } from './reports.mjs';
import { reportsToFollowUp } from '../../src/lib/reports-client.js';
import { REPORT_CONSENT_VERSION } from '../../src/lib/report-options.js';

const TODAY = '2026-12-07';
const good = {
  action: 'start',
  consent: true,
  consentVersion: REPORT_CONSENT_VERSION,
  agency: 'LGU',
  place: 'ncr-las-pinas',
  service: 'lgu-permit-renewal',
  complexity: 'SIMPLE',
  submittedOn: '2026-11-16',
};

describe('starting a report', () => {
  it('keeps only the allowed fields', () => {
    const r = checkStart({ ...good, name: 'Juan', note: 'the officer asked for a bribe' }, TODAY);
    expect(r).toEqual({
      ok: true,
      value: { agency: 'LGU', place: 'ncr-las-pinas', service: 'lgu-permit-renewal', complexity: 'SIMPLE', submittedOn: '2026-11-16', consentVersion: REPORT_CONSENT_VERSION },
    });
  });

  it('needs consent', () => {
    expect(checkStart({ ...good, consent: false }, TODAY).error).toBe('consent_required');
    expect(checkStart({ ...good, consentVersion: '2020-01-01' }, TODAY).error).toBe('consent_outdated');
  });

  it('rejects anything outside the fixed lists', () => {
    expect(checkStart({ ...good, place: 'Las Piñas' }, TODAY).error).toBe('place');
    expect(checkStart({ ...good, service: 'bir-registration' }, TODAY).error).toBe('service');
    expect(checkStart({ ...good, agency: 'OTHER' }, TODAY).error).toBe('agency');
  });

  it('rejects future and very old dates, and honeypot submissions', () => {
    expect(checkStart({ ...good, submittedOn: '2026-12-08' }, TODAY).error).toBe('date_future');
    expect(checkStart({ ...good, submittedOn: '2024-01-01' }, TODAY).error).toBe('date_too_old');
    expect(checkStart({ ...good, submittedOn: '2026-02-30x' }, TODAY).error).toBe('date');
    expect(checkStart({ ...good, website: 'http://spam' }, TODAY).error).toBe('spam');
  });
});

describe('finishing a report', () => {
  const report = { submittedOn: '2026-11-16' };
  it('accepts a release date on or after submission', () => {
    expect(checkFinish({ outcome: 'released', releasedOn: '2026-11-20' }, report, TODAY).value).toEqual({
      status: 'released',
      releasedOn: '2026-11-20',
    });
    expect(checkFinish({ outcome: 'released', releasedOn: '2026-11-10' }, report, TODAY).error).toBe('date_before_submission');
    expect(checkFinish({ outcome: 'released', releasedOn: '2026-12-25' }, report, TODAY).error).toBe('date_future');
  });

  it('restarts the count when more documents were asked for', () => {
    expect(checkFinish({ outcome: 'more_docs', newSubmittedOn: '2026-11-25' }, report, TODAY).value).toEqual({
      status: 'waiting',
      submittedOn: '2026-11-25',
      restarted: true,
    });
  });

  it('keeps the report open when the visitor is still waiting', () => {
    expect(checkFinish({ outcome: 'still_waiting' }, report, TODAY).value).toEqual({ status: 'waiting' });
  });
});

describe('published totals', () => {
  const row = (i, extra = {}) => ({
    agency: 'LGU',
    place: 'ncr-makati',
    service: 'lgu-permit-renewal',
    status: 'released',
    submittedOn: '2026-11-02',
    releasedOn: `2026-11-${String(3 + i).padStart(2, '0')}`,
    confirmed: i < 3,
    ...extra,
  });

  it('shows only a countdown below 10 finished reports', () => {
    const rows = Array.from({ length: 9 }, (_, i) => row(i)).concat([row(0, { status: 'waiting', releasedOn: null })]);
    const s = summarize(rows, TODAY);
    expect(s.totalReports).toBe(10);
    expect(s.offices[0]).toMatchObject({ reports: 10, finished: 9, finishedNeeded: 1, figure: null });
  });

  it('needs 3 confirmed reports too', () => {
    const rows = Array.from({ length: 10 }, (_, i) => row(i, { confirmed: false }));
    expect(summarize(rows, TODAY).offices[0]).toMatchObject({ finishedNeeded: 0, confirmedNeeded: 3, figure: null });
  });

  it('publishes the median and middle range in working days once both thresholds are met', () => {
    const rows = Array.from({ length: 10 }, (_, i) => row(i));
    const o = summarize(rows, TODAY).offices[0];
    expect(o.figure).not.toBeNull();
    expect(o.figure.p25).toBeLessThanOrEqual(o.figure.medianWorkingDays);
    expect(o.figure.medianWorkingDays).toBeLessThanOrEqual(o.figure.p75);
  });

  it('leaves out reports older than 12 months', () => {
    expect(summarize([row(0, { submittedOn: '2025-11-01', releasedOn: '2025-11-05' })], TODAY).totalReports).toBe(0);
  });
});

describe('follow-up prompts', () => {
  const r = { id: 'a', token: 't', agency: 'LGU', submittedOn: '2026-11-16', deadline: '2026-11-19', status: 'waiting' };
  it('asks once the deadline has passed, then waits a week before asking again', () => {
    expect(reportsToFollowUp([r], '2026-11-19')).toHaveLength(0);
    expect(reportsToFollowUp([r], '2026-11-20')).toHaveLength(1);
    expect(reportsToFollowUp([{ ...r, askedOn: '2026-11-20' }], '2026-11-25')).toHaveLength(0);
    expect(reportsToFollowUp([{ ...r, askedOn: '2026-11-20' }], '2026-11-27')).toHaveLength(1);
    expect(reportsToFollowUp([{ ...r, status: 'released' }], '2026-12-07')).toHaveLength(0);
  });
});
