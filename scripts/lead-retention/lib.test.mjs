import { describe, expect, it } from 'vitest';
import { DAY_MS, expired, nextLink, purgeExpired } from './lib.mjs';

describe('lead retention', () => {
  const now = Date.parse('2026-12-06T00:00:00Z');
  it('picks only submissions past the limit', () => {
    const subs = [
      { id: 'old', created_at: new Date(now - 366 * DAY_MS).toISOString() },
      { id: 'new', created_at: new Date(now - 10 * DAY_MS).toISOString() },
      { id: 'bad', created_at: 'nope' },
    ];
    expect(expired(subs, 365, now).map((s) => s.id)).toEqual(['old']);
  });
  it('follows the next page link', () => {
    expect(nextLink('<https://a/x?page=2>; rel="next", <https://a/x?page=9>; rel="last"')).toBe('https://a/x?page=2');
    expect(nextLink('<https://a/x?page=9>; rel="last"')).toBeNull();
    expect(nextLink(null)).toBeNull();
  });
});

describe('purgeExpired', () => {
  const old = new Date(Date.now() - 400 * DAY_MS).toISOString();
  const json = (body) => ({ ok: true, json: async () => body, headers: new Map() });
  it('only touches the lead form', async () => {
    const calls = [];
    const fetchImpl = async (url, opts = {}) => {
      calls.push(`${opts.method ?? 'GET'} ${url.replace('https://api.netlify.com/api/v1', '')}`);
      if (url.endsWith('/forms')) return json([{ id: 'f-other', name: 'contact' }, { id: 'f-lead', name: 'lead' }]);
      if (url.includes('/forms/f-lead/submissions')) return json(url.includes('spam') ? [] : [{ id: 's1', created_at: old }]);
      return { ok: true, headers: new Map() };
    };
    const r = await purgeExpired({ token: 't', siteId: 'site', days: 365, log: () => {}, fetchImpl });
    expect(r.deleted).toBe(1);
    expect(calls.some((c) => c.includes('f-other'))).toBe(false);
    expect(calls).toContain('DELETE /submissions/s1');
  });
});
