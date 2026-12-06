import { describe, expect, it } from 'vitest';
import { DAY_MS, expired, nextLink } from './lib.mjs';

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
