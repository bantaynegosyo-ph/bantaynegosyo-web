import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkAnswerDate, finishReport, isIsoDate, normalizeMyReports, reportsToFollowUp } from './reports-client.js';

const base = { id: 'a', token: 't', agency: 'BIR', place: 'ncr-manila', service: 'bir-registration', submittedOn: '2026-11-02', deadline: '2026-11-05', status: 'waiting' };

describe('isIsoDate', () => {
  it('accepts real dates only', () => {
    expect(isIsoDate('2026-12-07')).toBe(true);
    expect(isIsoDate('2026-02-30')).toBe(false);
    expect(isIsoDate('12/07/2026')).toBe(false);
    expect(isIsoDate('')).toBe(false);
  });
});

describe('normalizeMyReports', () => {
  it('drops reports with a bad submission date or status', () => {
    expect(normalizeMyReports([base, { ...base, submittedOn: 'soon' }, { ...base, status: 'x' }])).toEqual([base]);
  });
  it('drops malformed optional dates but keeps the report', () => {
    const [r] = normalizeMyReports([{ ...base, deadline: 'nope', askedOn: '2026-13-01' }]);
    const { deadline: _d, ...withoutDeadline } = base;
    expect(r).toEqual(withoutDeadline);
    expect(reportsToFollowUp([r], '2026-12-07')).toHaveLength(1);
  });
});

describe('checkAnswerDate', () => {
  it('matches the server rules', () => {
    expect(checkAnswerDate('2026-11-10', '2026-11-02', '2026-12-07')).toBe(null);
    expect(checkAnswerDate('2026-12-08', '2026-11-02', '2026-12-07')).toBe('date_future');
    expect(checkAnswerDate('2026-11-01', '2026-11-02', '2026-12-07')).toBe('date_before_submission');
    expect(checkAnswerDate('2026-11', '2026-11-02', '2026-12-07')).toBe('date');
  });
});

describe('finishReport', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('sends "still waiting" to the server', async () => {
    const fetch = vi.fn(async () => new Response(JSON.stringify({ ok: true }), { status: 200 }));
    vi.stubGlobal('fetch', fetch);
    await finishReport(base, { outcome: 'still_waiting' });
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ action: 'finish', id: 'a', token: 't', outcome: 'still_waiting' });
  });
});
