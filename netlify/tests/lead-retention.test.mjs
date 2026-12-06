// The scheduled retention function's configuration
// (docs/lead-form-test-plan.md, "Integration > Retention").
import { afterEach, describe, expect, it, vi } from 'vitest';
import handler, { config } from '../functions/lead-retention.mjs';

afterEach(() => {
  delete process.env.NETLIFY_AUTH_TOKEN;
  vi.restoreAllMocks();
});

describe('lead-retention function', () => {
  it('runs weekly', () => expect(config.schedule).toBe('@weekly'));

  it('does nothing and calls nothing without a token', async () => {
    const f = vi.fn();
    globalThis.fetch = f;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await handler(new Request('https://x/'), { site: { id: 'site1' } });
    expect(f).not.toHaveBeenCalled();
  });

  it('takes the site ID from Netlify and only reads the lead form', async () => {
    process.env.NETLIFY_AUTH_TOKEN = 'nf_test';
    const urls = [];
    globalThis.fetch = vi.fn(async (url) => {
      urls.push(url);
      return { ok: true, status: 200, headers: new Map(), json: async () => (url.endsWith('/forms') ? [{ id: 'f1', name: 'lead' }] : []) };
    });
    vi.spyOn(console, 'log').mockImplementation(() => {});
    await handler(new Request('https://x/'), { site: { id: 'site1' } });
    expect(urls[0]).toBe('https://api.netlify.com/api/v1/sites/site1/forms');
    expect(urls.slice(1).every((u) => u.includes('/forms/f1/submissions'))).toBe(true);
  });

  it('logs a listing failure instead of crashing', async () => {
    process.env.NETLIFY_AUTH_TOKEN = 'nf_test';
    globalThis.fetch = vi.fn(async () => ({ ok: false, status: 401, headers: new Map() }));
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    await handler(new Request('https://x/'), { site: { id: 'site1' } });
    expect(err).toHaveBeenCalledWith(expect.stringMatching(/HTTP 401/));
  });
});
