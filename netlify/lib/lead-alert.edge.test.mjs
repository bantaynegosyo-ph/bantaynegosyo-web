// Server-side edge cases (docs/lead-form-test-plan.md, "Unit > Server validation").
import { describe, expect, it } from 'vitest';
import { leadAlert, submissionProblems } from './lead-alert.mjs';

const good = {
  name: 'Ana',
  mobile: '09171234567',
  email: '',
  contactVia: 'call',
  consent: 'yes',
  consentVersion: '2026-12-06.2',
  consentAt: '2026-12-06T10:00:00Z',
  'bot-field': '',
};

describe('submissionProblems', () => {
  it('accepts mobile-only and email-only leads, with any channel', () => {
    expect(submissionProblems(good)).toEqual([]);
    for (const contactVia of ['sms', 'viber', 'email']) {
      expect(submissionProblems({ ...good, mobile: '', email: 'a@b.ph', contactVia })).toEqual([]);
    }
  });
  it('a missing honeypot field is fine; a filled one is not', () => {
    const { 'bot-field': _omit, ...noBot } = good;
    expect(submissionProblems(noBot)).toEqual([]);
    expect(submissionProblems({ ...good, 'bot-field': 'x' })).toContain('honeypot filled');
  });
  it.each([
    ['name', { name: '' }, 'no name'],
    ['name spaces', { name: '   ' }, 'no name'],
    ['consent no', { consent: 'no' }, 'no consent'],
    ['consent true', { consent: true }, 'no consent'],
    ['consentAt', { consentAt: '' }, 'no consent time'],
    ['consentAt bad', { consentAt: 'yesterday' }, 'no consent time'],
    ['consentVersion', { consentVersion: '' }, 'no consent version'],
    ['no contact', { mobile: '', email: '' }, 'no contact'],
    ['bad mobile', { mobile: '12345' }, 'bad mobile'],
    ['bad email', { email: 'a@b' }, 'bad email'],
    ['long name', { name: 'x'.repeat(101) }, 'name too long'],
    ['long page', { page: 'x'.repeat(101) }, 'page too long'],
  ])('flags %s', (_, patch, problem) => expect(submissionProblems({ ...good, ...patch })).toContain(problem));
  it.each([undefined, null, 'x', 42, [], { name: { a: 1 } }])('rejects malformed payload %o without throwing', (data) => {
    expect(() => submissionProblems(data ?? undefined)).not.toThrow();
    expect(submissionProblems(data ?? undefined).length).toBeGreaterThan(0);
  });
});

describe('leadAlert', () => {
  it('reply-to only for a valid email', () => {
    expect(leadAlert({ data: { ...good, email: 'a@b.ph' } }).replyTo).toBe('a@b.ph');
    expect(leadAlert({ data: { ...good, email: 'a@b.ph\nBcc: x@y.z' } }).replyTo).toBeUndefined();
  });
  it('strips control characters from every single-line field', () => {
    const a = leadAlert({ data: { ...good, name: 'A\u0000B\u0007C', city: 'Line\r\nTwo\tTab' } });
    expect(a.subject).toBe('New lead: A B C');
    expect(a.text).toMatch(/City: Line Two Tab\n/);
  });
  it('keeps line breaks in the case details but bounds their length', () => {
    const a = leadAlert({ data: { ...good, details: 'One\nTwo\t\tthree' + 'x'.repeat(4000) } });
    expect(a.text).toMatch(/One\nTwo three/);
    expect(a.text).not.toMatch(/x{2990}x{11}/);
  });
});
