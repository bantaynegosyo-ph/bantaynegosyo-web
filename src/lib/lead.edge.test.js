// Edge cases for the lead helpers (see docs/lead-form-test-plan.md, "Unit").
import { describe, expect, it } from 'vitest';
import { closureFlow } from '../flows/closure.jsx';
import { loaFlow } from '../flows/loa.jsx';
import { bfpFlow } from '../flows/bfp.jsx';
import { delayFlow } from '../flows/delay.jsx';
import {
  caseKey,
  CONSENT_VERSION,
  contactViaFor,
  LEAD_FIELDS,
  leadBody,
  leadErrors,
  leadSummary,
  MAX_LENGTH,
  readSavedContact,
  readSentMarks,
} from './lead.js';

const TODAY = '2026-12-06';
const NOW = Date.parse('2026-12-06T00:00:00Z');
const DAY = 24 * 60 * 60 * 1000;
const ago = (days) => new Date(NOW - days * DAY).toISOString();
const ok = { name: 'Ana', mobile: '09171234567', email: '', contactVia: 'call', city: '', details: '', consent: true };
const params = (lead, extra = {}) => new URLSearchParams(leadBody(lead, extra));

describe('leadErrors: missing and blank fields', () => {
  it.each([undefined, null, {}, { name: null, mobile: undefined, email: {}, consent: 'yes' }])(
    'never throws on %o and asks for name, contact and consent',
    (lead) => {
      const e = leadErrors(lead);
      expect(Object.keys(e)).toEqual(expect.arrayContaining(['name', 'mobile', 'consent']));
    }
  );

  it('treats whitespace-only values as empty', () => {
    const e = leadErrors({ ...ok, name: '   ', mobile: '  ', email: '   ', city: '  ' });
    expect(e.name).toBeDefined();
    expect(e.mobile).toMatch(/mobile number or an email/);
    expect(e.email).toBeUndefined();
    expect(e.city).toBeUndefined();
  });

  it('consent must be exactly true', () => {
    for (const consent of [undefined, false, 'yes', 1]) expect(leadErrors({ ...ok, consent })).toHaveProperty('consent');
  });
});

describe('leadErrors: mobile numbers', () => {
  it.each(['09171234567', '0917 123 4567', '0917-123-4567', '(0917) 123 4567', '+639171234567', '639171234567', '+63 917 123 4567'])(
    'accepts %s',
    (mobile) => expect(leadErrors({ ...ok, mobile })).toEqual({})
  );
  it.each(['12345', '0917123456', '091712345678', '08171234567', '+6309171234567', '0917.123.4567', '0917 123 4567 ext 2', '++639171234567', '+1 917 123 4567'])(
    'rejects %s',
    (mobile) => expect(leadErrors({ ...ok, mobile })).toHaveProperty('mobile')
  );
});

describe('leadErrors: email and channels', () => {
  it.each(['a@b.ph', 'first.last+tag@sub.example.com.ph'])('accepts %s', (email) =>
    expect(leadErrors({ ...ok, email })).toEqual({})
  );
  it.each(['a', 'a@b', '@b.ph', 'a b@c.ph', 'a@b .ph'])('rejects %s', (email) =>
    expect(leadErrors({ ...ok, email })).toHaveProperty('email')
  );
  it('email only is fine for every channel', () => {
    for (const contactVia of ['call', 'sms', 'viber', 'email']) {
      expect(leadErrors({ ...ok, mobile: '', email: 'a@b.ph', contactVia })).toEqual({});
    }
  });
  it('Email channel needs an email; SMS and Viber need nothing extra with a mobile', () => {
    expect(leadErrors({ ...ok, contactVia: 'email' })).toHaveProperty('email');
    expect(leadErrors({ ...ok, contactVia: 'sms' })).toEqual({});
    expect(leadErrors({ ...ok, contactVia: 'viber' })).toEqual({});
  });
});

describe('leadErrors: lengths', () => {
  it.each(Object.entries(MAX_LENGTH))('%s: max %i passes, one more fails', (key, max) => {
    const at = key === 'mobile' ? {} : { [key]: key === 'email' ? `${'a'.repeat(max - 5)}@b.ph` : 'x'.repeat(max) };
    expect(leadErrors({ ...ok, ...at })[key]).toBeUndefined();
    expect(leadErrors({ ...ok, [key]: 'x'.repeat(max + 1) })[key]).toMatch(/under/);
  });
});

describe('leadBody', () => {
  it('sends exactly the registered fields', () => {
    expect([...params(ok).keys()].sort()).toEqual(['bot-field', 'form-name', ...LEAD_FIELDS].sort());
  });
  it('fills missing optional fields with empty strings and never throws', () => {
    const p = params(null);
    expect(p.get('name')).toBe('');
    expect(p.get('consent')).toBe('no');
    expect(p.get('contactVia')).toBe('call');
  });
  it('round-trips Unicode and special characters', () => {
    const details = 'Ñoño & Co. ₱1,000 = 50% off?\n"quoted" <tag> #hash';
    expect(params({ ...ok, name: 'José Peña', details }).get('details')).toBe(details);
    expect(params({ ...ok, name: 'José Peña' }).get('name')).toBe('José Peña');
  });
  it('normalizes the mobile number and derives the channel', () => {
    expect(params({ ...ok, mobile: '+63 917-123-4567' }).get('mobile')).toBe('+639171234567');
    expect(params({ ...ok, mobile: '', email: 'a@b.ph', contactVia: 'viber' }).get('contactVia')).toBe('email');
    expect(params({ ...ok, contactVia: 'fax' }).get('contactVia')).toBe('call');
  });
  it('sends consent time and version only with consent', () => {
    const at = '2026-12-06T10:00:00.000Z';
    const yes = params({ ...ok, consentAt: at });
    expect(yes.get('consent')).toBe('yes');
    expect(yes.get('consentAt')).toBe(at);
    expect(yes.get('consentVersion')).toBe(CONSENT_VERSION);
    expect(params({ ...ok, consent: false, consentAt: at }).get('consentAt')).toBe('');
  });
  it('extra values (check, outcome, page) are included', () => {
    const p = params(ok, { check: 'Closing your business', outcome: 'o', page: '#/closure/result' });
    expect(p.get('check')).toBe('Closing your business');
    expect(p.get('page')).toBe('#/closure/result');
  });
});

describe('contactViaFor', () => {
  it('picks email only when there is no mobile', () => {
    expect(contactViaFor({ mobile: '0917', email: 'a@b.ph', contactVia: 'sms' })).toBe('sms');
    expect(contactViaFor({ mobile: ' ', email: 'a@b.ph', contactVia: 'sms' })).toBe('email');
    expect(contactViaFor(undefined)).toBe('call');
  });
});

describe('leadSummary on malformed answers', () => {
  const clean = (s) => {
    expect(s.details).not.toMatch(/undefined|NaN|\[object Object\]/);
    expect(s.outcome).not.toMatch(/undefined|NaN|\[object Object\]/);
  };
  const cases = {
    closure: [
      closureFlow.initial,
      { ...closureFlow.initial, caseCount: 2, allegedOpenCases: [null, { taxForm: 5 }] },
      { ...closureFlow.example, precedingYearGrossSalesPhp: 0 },
      { ...closureFlow.example, allegedOpenCases: closureFlow.example.allegedOpenCases.map((c) => ({ ...c, taxablePeriod: '' })) },
    ],
    loa: [
      loaFlow.initial,
      { ...loaFlow.example, taxableYearsCovered: [], dateServed: '2099-01-01' },
      { ...loaFlow.example, dateServed: 'not a date' },
    ],
    bfp: [bfpFlow.initial, { ...bfpFlow.example, floorAreaSqm: 0 }, { ...bfpFlow.example, quotedItems: [] }],
    delay: [
      delayFlow.initial,
      { ...delayFlow.example, dateSubmitted: '2099-01-01' },
      { ...delayFlow.example, dateSubmitted: 'garbage', receivingRef: '' },
    ],
  };
  for (const [id, list] of Object.entries(cases)) {
    it.each(list.map((a, i) => [i, a]))(`${id} case %i stays readable`, (_, a) => clean(leadSummary(id, a, TODAY)));
  }
  it('each flow names its own situation', () => {
    expect(leadSummary('closure', closureFlow.example, TODAY).details).toMatch(/closing my business/);
    expect(leadSummary('loa', loaFlow.example, TODAY).details).toMatch(/audit letter/);
    expect(leadSummary('bfp', bfpFlow.example, TODAY).details).toMatch(/fire safety/);
    expect(leadSummary('delay', delayFlow.example, TODAY).details).toMatch(/I applied for/);
  });
  it('includes the closing request exactly once', () => {
    const d = leadSummary('closure', closureFlow.example, TODAY).details;
    expect(d.match(/Please help me with the next steps/g)).toHaveLength(1);
  });
});

describe('device storage: saved contact', () => {
  const saved = { name: 'Ana', mobile: '09171234567', email: '', contactVia: 'sms', city: '', savedAt: ago(0) };
  it('expires at exactly 90 days', () => {
    expect(readSavedContact({ ...saved, savedAt: new Date(NOW - 90 * DAY + 1).toISOString() }, NOW)).not.toBeNull();
    expect(readSavedContact({ ...saved, savedAt: ago(90) }, NOW)).toBeNull();
  });
  it('accepts up to a day of clock skew, not further into the future', () => {
    expect(readSavedContact({ ...saved, savedAt: ago(-0.5) }, NOW)).not.toBeNull();
    expect(readSavedContact({ ...saved, savedAt: ago(-2) }, NOW)).toBeNull();
  });
  it.each([undefined, null, 42, 'x', [], [saved], { ...saved, savedAt: 'nope' }, { ...saved, savedAt: 12 }])(
    'returns null for %o',
    (v) => expect(readSavedContact(v, NOW)).toBeNull()
  );
  it('drops non-string values and caps long ones', () => {
    const r = readSavedContact({ ...saved, name: 123, city: 'c'.repeat(500), extra: 'x' }, NOW);
    expect(r.name).toBe('');
    expect(r.city).toHaveLength(MAX_LENGTH.city);
    expect(r).not.toHaveProperty('extra');
    expect(r.contactVia).toBe('sms');
  });
});

describe('device storage: sent marks', () => {
  it('expires at exactly 90 days and rejects odd shapes', () => {
    const marks = readSentMarks(
      {
        a: { at: new Date(NOW - 90 * DAY + 1).toISOString(), caseKey: 'k' },
        b: { at: ago(90), caseKey: 'k' },
        c: { at: ago(-2), caseKey: 'k' },
        d: { at: ago(1), caseKey: 5 },
        e: null,
        f: [],
      },
      NOW
    );
    expect(Object.keys(marks)).toEqual(['a']);
  });
  it.each([null, 'x', [], 7])('returns {} for %o', (v) => expect(readSentMarks(v, NOW)).toEqual({}));
  it('case key follows the case text', () => {
    const a = leadSummary('closure', closureFlow.example, TODAY).details;
    const b = leadSummary('closure', { ...closureFlow.example, precedingYearGrossSalesPhp: 1 }, TODAY).details;
    expect(caseKey(a)).toBe(caseKey(a));
    expect(caseKey(a)).not.toBe(caseKey(b));
  });
});
