import { describe, expect, it } from 'vitest';
import { leadAlert } from './lead-alert-lib.mjs';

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
