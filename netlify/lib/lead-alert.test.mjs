import { describe, expect, it } from 'vitest';
import { leadAlert, submissionProblems } from './lead-alert.mjs';

describe('lead alert email', () => {
  it('lists the lead and their case', () => {
    const a = leadAlert({
      id: 's1',
      created_at: '2026-12-06T00:00:00Z',
      data: { name: 'Ana\nCruz', mobile: '09171234567', email: 'ana@x.ph', check: 'Closing your business', details: 'Line 1\nLine 2' },
    });
    expect(a.subject).toBe('New lead: Ana Cruz (Closing your business)');
    expect(a.text).toMatch(/Mobile: 09171234567/);
    expect(a.text).toMatch(/Line 1\nLine 2/);
    expect(a.replyTo).toBe('ana@x.ph');
  });
  it('copes with missing data', () => {
    const a = leadAlert({});
    expect(a.subject).toBe('New lead: Someone');
    expect(a.replyTo).toBeUndefined();
  });
});

describe('server-side check', () => {
  const good = {
    name: 'Ana',
    mobile: '0917 123 4567',
    email: '',
    consent: 'yes',
    consentVersion: '2026-12-06.2',
    consentAt: '2026-12-06T10:00:00Z',
    'bot-field': '',
  };
  it('accepts a valid lead', () => expect(submissionProblems(good)).toEqual([]));
  it('rejects posts that skipped the browser checks', () => {
    expect(submissionProblems({ ...good, consent: 'no' })).toContain('no consent');
    expect(submissionProblems({ ...good, mobile: '' })).toContain('no contact');
    expect(submissionProblems({ ...good, mobile: '123' })).toContain('bad mobile');
    expect(submissionProblems({ ...good, email: 'x' })).toContain('bad email');
    expect(submissionProblems({ ...good, name: ' ' })).toContain('no name');
    expect(submissionProblems(undefined)).toContain('no consent');
    expect(submissionProblems({ ...good, consentAt: '' })).toContain('no consent time');
    expect(submissionProblems({ ...good, consentVersion: '' })).toContain('no consent version');
    expect(submissionProblems({ ...good, details: 'x'.repeat(3001) })).toContain('details too long');
  });

  it('keeps alert lines to one bounded line', () => {
    const a = leadAlert({ data: { name: 'A\r\nBcc: x@y', city: 'c'.repeat(500), details: 'd'.repeat(5000) } });
    expect(a.subject).not.toMatch(/[\r\n]/);
    expect(a.text).toMatch(/City: c{200}\n/);
    expect(a.text).not.toMatch(/d{3001}/);
  });
});
