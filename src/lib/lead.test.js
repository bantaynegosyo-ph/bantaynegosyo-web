import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { closureFlow } from '../flows/closure.jsx';
import { loaFlow } from '../flows/loa.jsx';
import { bfpFlow } from '../flows/bfp.jsx';
import { delayFlow } from '../flows/delay.jsx';
import {
  caseKey,
  LEAD_FIELDS,
  leadBody,
  leadErrors,
  leadSummary,
  privacyPlaceholders,
  readSavedContact,
  readSentMarks,
} from './lead.js';

const TODAY = '2026-12-06';
const ok = { name: 'Ana', mobile: '0917 123 4567', email: '', contactVia: 'call', city: '', details: 'x', consent: true };

describe('leadSummary', () => {
  it.each([closureFlow, loaFlow, bfpFlow, delayFlow].map((f) => [f.id, f]))('%s sample case gives a summary', (id, flow) => {
    const s = leadSummary(id, flow.example, TODAY);
    expect(s.outcome).not.toBe('');
    expect(s.details).toMatch(/next steps/);
    expect(s.details).not.toMatch(/undefined|NaN/);
  });

  it('closure summary carries the amounts', () => {
    expect(leadSummary('closure', closureFlow.example, TODAY).details).toMatch(/₱/);
  });

  it('never throws on broken answers', () => {
    expect(leadSummary('closure', null, TODAY)).toEqual({ outcome: '', details: '' });
    expect(leadSummary('nope', {}, TODAY)).toEqual({ outcome: '', details: '' });
  });
});

describe('leadErrors', () => {
  it('accepts a valid lead', () => expect(leadErrors(ok)).toEqual({}));
  it('needs consent', () => expect(leadErrors({ ...ok, consent: false })).toHaveProperty('consent'));
  it('needs a name', () => expect(leadErrors({ ...ok, name: ' ' })).toHaveProperty('name'));
  it('needs some way to reach the person', () => expect(leadErrors({ ...ok, mobile: '' })).toHaveProperty('mobile'));
  it('checks PH mobile format', () => {
    expect(leadErrors({ ...ok, mobile: '12345' })).toHaveProperty('mobile');
    expect(leadErrors({ ...ok, mobile: '+63 917-123-4567' })).toEqual({});
  });
  it('accepts email only, whatever channel is picked, and sends it as email', () => {
    const emailOnly = { ...ok, mobile: '', email: 'a@b.ph', contactVia: 'call' };
    expect(leadErrors(emailOnly)).toEqual({});
    expect(new URLSearchParams(leadBody(emailOnly, {})).get('contactVia')).toBe('email');
  });

  it('limits field lengths', () => {
    expect(leadErrors({ ...ok, details: 'x'.repeat(3001) })).toHaveProperty('details');
    expect(leadErrors({ ...ok, name: 'x'.repeat(101) })).toHaveProperty('name');
  });

  it('email contact needs an email', () => {
    expect(leadErrors({ ...ok, contactVia: 'email' })).toHaveProperty('email');
    expect(leadErrors({ ...ok, mobile: '', email: 'a@b.ph', contactVia: 'email' })).toEqual({});
  });
});

describe('leadBody', () => {
  it('sends exactly the registered fields, URL-encoded', () => {
    const body = new URLSearchParams(leadBody(ok, { check: 'Closing', outcome: 'o', page: '#/closure/result' }));
    expect([...body.keys()].sort()).toEqual(['form-name', 'bot-field', ...LEAD_FIELDS].sort());
    expect(body.get('form-name')).toBe('lead');
    expect(body.get('mobile')).toBe('09171234567');
    expect(body.get('consent')).toBe('yes');
  });

  it('matches the hidden form Netlify registers', () => {
    const html = readFileSync(new URL('../../public/__forms.html', import.meta.url), 'utf8');
    const names = [...html.matchAll(/<(?:input|textarea)[^>]*name="([^"]+)"/g)].map((m) => m[1]).filter((n) => n !== 'lead');
    expect(names.sort()).toEqual(['form-name', 'bot-field', ...LEAD_FIELDS].sort());
  });
});

describe('on-device storage', () => {
  const now = Date.parse('2026-12-06T00:00:00Z');
  const day = 24 * 60 * 60 * 1000;
  const at = (daysAgo) => new Date(now - daysAgo * day).toISOString();

  it('reads saved contact details only while fresh', () => {
    const saved = { name: 'Ana', mobile: '09171234567', email: 5, savedAt: at(10) };
    expect(readSavedContact(saved, now)).toMatchObject({ name: 'Ana', mobile: '09171234567', email: '' });
    expect(readSavedContact({ ...saved, savedAt: at(91) }, now)).toBeNull();
    expect(readSavedContact({ name: 'Ana' }, now)).toBeNull();
    expect(readSavedContact(null, now)).toBeNull();
    expect(readSavedContact({ ...saved, contactVia: 'fax' }, now).contactVia).toBe('call');
    expect(readSavedContact({ ...saved, name: 'x'.repeat(500) }, now).name).toHaveLength(100);
  });

  it('keeps only fresh sent marks, never old ones holding case text', () => {
    const marks = readSentMarks(
      {
        closure: { at: at(1), caseKey: 'abc' },
        loa: { at: at(100), caseKey: 'def' },
        bfp: { at: at(1), summary: 'full case text' },
        delay: '2026-01-01',
      },
      now
    );
    expect(Object.keys(marks)).toEqual(['closure']);
  });

  it('fingerprints the case without keeping its text', () => {
    expect(caseKey('a')).toBe(caseKey('a'));
    expect(caseKey('a')).not.toBe(caseKey('b'));
    expect(caseKey('Form 2551Q ₱19,500')).not.toMatch(/2551Q/);
  });
});

describe('privacy placeholders', () => {
  it('lists unfilled placeholders', () => {
    expect(privacyPlaceholders({ controller: '[ORG]', email: 'dpo@x.ph' })).toEqual(['controller']);
    expect(privacyPlaceholders({ controller: 'Acme Inc.', email: 'dpo@x.ph' })).toEqual([]);
  });
});
