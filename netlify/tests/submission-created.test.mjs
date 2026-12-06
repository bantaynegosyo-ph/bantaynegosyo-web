// The submission-created function end to end, with Netlify and Resend mocked
// (docs/lead-form-test-plan.md, "Integration > Netlify submission").
// Lives outside netlify/functions so it is not deployed as a function.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import handler from '../functions/submission-created.mjs';

const valid = {
  name: 'Ana Cruz',
  mobile: '09171234567',
  email: 'ana@example.ph',
  contactVia: 'call',
  check: 'Closing your business',
  outcome: 'Asked ₱18,500 more than the law allows',
  details: 'I am closing my business.',
  consent: 'yes',
  consentVersion: '2026-12-06.2',
  consentAt: '2026-12-06T10:00:00Z',
};
const call = (payload) => handler(new Request('https://x/', { method: 'POST', body: JSON.stringify({ payload }) }));

let fetchMock;
beforeEach(() => {
  fetchMock = vi.fn(async () => ({ ok: true, status: 200 }));
  globalThis.fetch = fetchMock;
  Object.assign(process.env, {
    RESEND_API_KEY: 're_test',
    LEAD_ALERT_TO: 'owner@example.ph, partner@example.ph',
    LEAD_ALERT_FROM: 'Leads <leads@example.com>',
    NETLIFY_AUTH_TOKEN: 'nf_test',
  });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  for (const k of ['RESEND_API_KEY', 'LEAD_ALERT_TO', 'LEAD_ALERT_FROM', 'NETLIFY_AUTH_TOKEN']) delete process.env[k];
  vi.restoreAllMocks();
});

describe('submission-created', () => {
  it('emails a valid lead through Resend', async () => {
    const res = await call({ id: 'sub1', form_name: 'lead', created_at: '2026-12-06T10:00:01Z', data: valid });
    expect(await res.text()).toBe('ok');
    const [url, opts] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.resend.com/emails');
    expect(opts.headers.Authorization).toBe('Bearer re_test');
    expect(opts.headers['Idempotency-Key']).toBe('lead-sub1');
    const body = JSON.parse(opts.body);
    expect(body).toMatchObject({
      from: 'Leads <leads@example.com>',
      to: ['owner@example.ph', 'partner@example.ph'],
      subject: 'New lead: Ana Cruz (Closing your business)',
      reply_to: 'ana@example.ph',
    });
    expect(body.text).toMatch(/Mobile: 09171234567/);
    expect(body.text).toMatch(/I am closing my business\./);
  });

  it('ignores other forms', async () => {
    expect(await (await call({ id: 's', form_name: 'contact', data: valid })).text()).toBe('ignored');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects and deletes a post that skipped consent, without alerting', async () => {
    const res = await call({ id: 'bad1', form_name: 'lead', data: { ...valid, consent: 'no' } });
    expect(await res.text()).toBe('rejected');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, opts] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.netlify.com/api/v1/submissions/bad1');
    expect(opts.method).toBe('DELETE');
  });

  it('rejects without deleting when no Netlify token is set', async () => {
    delete process.env.NETLIFY_AUTH_TOKEN;
    await call({ id: 'bad2', form_name: 'lead', data: { ...valid, mobile: '', email: '' } });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends nothing and does not fail when Resend is not configured', async () => {
    delete process.env.RESEND_API_KEY;
    expect(await (await call({ id: 's', form_name: 'lead', data: valid })).text()).toBe('not configured');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('logs, without throwing, when Resend refuses', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 422 });
    expect(await (await call({ id: 's', form_name: 'lead', data: valid })).text()).toBe('ok');
    expect(console.error).toHaveBeenCalledWith(expect.stringMatching(/HTTP 422/));
  });
});
