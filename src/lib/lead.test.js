import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { closureFlow } from '../flows/closure.jsx';
import { loaFlow } from '../flows/loa.jsx';
import { bfpFlow } from '../flows/bfp.jsx';
import { delayFlow } from '../flows/delay.jsx';
import { LEAD_FIELDS, leadBody, leadErrors, leadSummary } from './lead.js';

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
