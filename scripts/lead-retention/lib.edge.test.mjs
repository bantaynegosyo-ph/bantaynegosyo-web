// Retention edge cases (docs/lead-form-test-plan.md, "Unit > Retention").
import { describe, expect, it } from 'vitest';
import { DAY_MS, expired, purgeExpired } from './lib.mjs';

const API = 'https://api.netlify.com/api/v1';
const NOW = Date.parse('2026-12-06T00:00:00Z');
const ago = (days) => new Date(Date.now() - days * DAY_MS).toISOString();

function fakeNetlify({ forms, pages = {}, spamPages = {}, failGet = null, failDelete = [] }) {
  const calls = [];
  const res = (ok, status, body, link) => ({
    ok,
    status,
    json: async () => body,
    headers: new Map(link ? [['link', link]] : []),
  });
  const fetchImpl = async (url, opts = {}) => {
    const method = opts.method ?? 'GET';
    const path = url.replace(API, '');
    calls.push(`${method} ${path}`);
    if (failGet && path.startsWith(failGet)) return res(false, 500);
    if (method === 'DELETE') {
      const id = path.split('/').pop();
      return failDelete.includes(id) ? res(false, 404) : res(true, 204);
    }
    if (path.endsWith('/forms')) return res(true, 200, forms);
    const spam = path.includes('state=spam');
    const page = Number(new URL(url).searchParams.get('page') ?? 1);
    const set = spam ? spamPages : pages;
    const next = set[page + 1] ? `<${url.replace(/&page=\d+/, '')}&page=${page + 1}>; rel="next"` : null;
    return res(true, 200, set[page] ?? [], next);
  };
  return { calls, fetchImpl };
}

const run = (f, extra = {}) =>
  purgeExpired({ token: 't', siteId: 's', days: 365, log: () => {}, fetchImpl: f.fetchImpl, ...extra });
const forms = [
  { id: 'contact-form', name: 'contact' },
  { id: 'lead-form', name: 'lead' },
];

describe('expired', () => {
  it('keeps exactly 365 days, deletes one millisecond more', () => {
    const subs = [
      { id: 'edge', created_at: new Date(NOW - 365 * DAY_MS).toISOString() },
      { id: 'past', created_at: new Date(NOW - 365 * DAY_MS - 1).toISOString() },
    ];
    expect(expired(subs, 365, NOW).map((s) => s.id)).toEqual(['past']);
  });
  it.each([undefined, null, '', 'not a date', 12345678])('ignores created_at %o', (created_at) =>
    expect(expired([{ id: 'x', created_at }], 365, NOW)).toEqual([])
  );
});

describe('purgeExpired', () => {
  it('pages through regular and spam lists and dedupes', async () => {
    const f = fakeNetlify({
      forms,
      pages: { 1: [{ id: 'a', created_at: ago(400) }], 2: [{ id: 'b', created_at: ago(10) }, { id: 'c', created_at: ago(500) }] },
      spamPages: { 1: [{ id: 'c', created_at: ago(500) }, { id: 'd', created_at: ago(366) }] },
    });
    const r = await run(f);
    expect(r).toEqual({ checked: 4, expired: 3, deleted: 3, failed: 0 });
    expect(f.calls.filter((c) => c.startsWith('DELETE')).sort()).toEqual([
      'DELETE /submissions/a',
      'DELETE /submissions/c',
      'DELETE /submissions/d',
    ]);
  });
  it('never touches other forms', async () => {
    const f = fakeNetlify({ forms, pages: { 1: [{ id: 'a', created_at: ago(400) }] } });
    await run(f);
    expect(f.calls.some((c) => c.includes('contact-form'))).toBe(false);
    expect(f.calls.some((c) => c.includes('/sites/s/submissions'))).toBe(false);
  });
  it('does nothing without a lead form', async () => {
    const f = fakeNetlify({ forms: [{ id: 'contact-form', name: 'contact' }] });
    expect(await run(f)).toEqual({ checked: 0, expired: 0, deleted: 0, failed: 0 });
    expect(f.calls).toEqual(['GET /sites/s/forms']);
  });
  it('dry run deletes nothing', async () => {
    const f = fakeNetlify({ forms, pages: { 1: [{ id: 'a', created_at: ago(400) }] } });
    const r = await run(f, { dryRun: true });
    expect(r.expired).toBe(1);
    expect(f.calls.some((c) => c.startsWith('DELETE'))).toBe(false);
  });
  it('counts partial delete failures and keeps going', async () => {
    const f = fakeNetlify({
      forms,
      pages: { 1: [{ id: 'a', created_at: ago(400) }, { id: 'b', created_at: ago(400) }] },
      failDelete: ['a'],
    });
    expect(await run(f)).toMatchObject({ deleted: 1, failed: 1 });
  });
  it('stops on a listing error before deleting anything', async () => {
    const f = fakeNetlify({ forms, pages: { 1: [{ id: 'a', created_at: ago(400) }] }, failGet: '/forms/lead-form' });
    await expect(run(f)).rejects.toThrow(/HTTP 500/);
    expect(f.calls.some((c) => c.startsWith('DELETE'))).toBe(false);
  });
  it('fails on an error listing forms', async () => {
    const f = fakeNetlify({ forms, failGet: '/sites/s/forms' });
    await expect(run(f)).rejects.toThrow(/HTTP 500/);
  });
});
