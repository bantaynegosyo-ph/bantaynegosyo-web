// @vitest-environment jsdom
// Component tests for the lead form (docs/lead-form-test-plan.md, "Component").
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { LeadForm } from './LeadForm.jsx';
import { CONTACT_KEY, SENT_KEY } from '../lib/lead.js';

const SUMMARY = { outcome: 'Asked ₱18,500 more than the law allows', details: 'I am closing my business.\n\nPlease help me with the next steps.' };

let observers;
let fetchMock;

class FakeObserver {
  constructor(cb) {
    this.cb = cb;
    observers.push(this);
  }
  observe(el) {
    this.el = el;
  }
  disconnect() {}
  fire(isIntersecting, top = 500) {
    act(() => this.cb([{ isIntersecting, boundingClientRect: { top } }]));
  }
}

const ok = () => Promise.resolve({ ok: true, status: 200 });
const fail = () => Promise.resolve({ ok: false, status: 500 });

function setup(props = {}) {
  const user = userEvent.setup();
  const utils = render(<LeadForm flowId="closure" flowTitle="Closing your business" summary={SUMMARY} {...props} />);
  return { user, ...utils };
}

const fill = async (user, { name = 'Ana Cruz', mobile = '0917 123 4567', consent = true } = {}) => {
  if (name) await user.type(screen.getByLabelText('Your name'), name);
  if (mobile) await user.type(screen.getByLabelText('Mobile number'), mobile);
  if (consent) await user.click(screen.getByRole('checkbox', { name: /I agree/ }));
};
const send = (user) => user.click(screen.getByRole('button', { name: /Send my request/ }));
const sentBody = (i = 0) => new URLSearchParams(fetchMock.mock.calls[i][1].body);

beforeEach(() => {
  observers = [];
  localStorage.clear();
  window.IntersectionObserver = FakeObserver;
  window.matchMedia = vi.fn(() => ({ matches: false }));
  Element.prototype.scrollIntoView = vi.fn();
  fetchMock = vi.fn(ok);
  globalThis.fetch = fetchMock;
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('initial state', () => {
  it('prefills the case and starts with consent and remember off', () => {
    setup();
    expect(screen.getByLabelText(/About your case/)).toHaveProperty('value', SUMMARY.details);
    expect(screen.getByRole('checkbox', { name: /I agree/ }).checked).toBe(false);
    expect(screen.getByRole('checkbox', { name: /Remember my contact details/ }).checked).toBe(false);
    expect(screen.getByRole('radio', { name: 'Call' }).checked).toBe(true);
  });

  it('has no axe violations', async () => {
    const { container } = setup();
    const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });

  it('names every control and groups the channel radios', () => {
    setup();
    const group = screen.getByRole('group', { name: 'Best way to reach you' });
    expect(within(group).getAllByRole('radio').map((r) => r.labels[0].textContent)).toEqual(['Call', 'Text', 'Viber', 'Email']);
  });
});

describe('validation', () => {
  it('lists every problem, focuses the first field and marks fields invalid', async () => {
    const { user } = setup();
    await send(user);
    const alert = screen.getByRole('alert');
    expect(within(alert).getAllByRole('listitem')).toHaveLength(3);
    expect(document.activeElement).toBe(screen.getByLabelText('Your name'));
    expect(screen.getByLabelText('Your name').getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByLabelText('Your name').getAttribute('aria-describedby')).toMatch(/-name-error/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('error links move focus to their field', async () => {
    const { user } = setup();
    await send(user);
    await user.click(screen.getByRole('link', { name: /tick the box/ }));
    expect(document.activeElement).toBe(screen.getByRole('checkbox', { name: /I agree/ }));
  });

  it('typing clears that field’s error', async () => {
    const { user } = setup();
    await send(user);
    await user.type(screen.getByLabelText('Your name'), 'A');
    expect(screen.getByLabelText('Your name').getAttribute('aria-invalid')).toBe('false');
  });

  it('switching channel clears stale contact errors', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('radio', { name: 'Email' }));
    await fill(user, { mobile: '0917 123 4567' });
    await send(user);
    expect(screen.getByRole('alert').textContent).toMatch(/add your email/);
    await user.click(screen.getByRole('radio', { name: 'Call' }));
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('sending', () => {
  it('posts URL-encoded fields to the Netlify form page and shows a focused thank-you', async () => {
    const { user } = setup();
    await fill(user);
    await send(user);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, opts] = fetchMock.mock.calls[0];
    expect(url).toBe('/__forms.html');
    expect(opts.headers['Content-Type']).toBe('application/x-www-form-urlencoded');
    const body = sentBody();
    expect(body.get('form-name')).toBe('lead');
    expect(body.get('mobile')).toBe('09171234567');
    expect(body.get('check')).toBe('Closing your business');
    expect(body.get('outcome')).toBe(SUMMARY.outcome);
    expect(body.get('details')).toBe(SUMMARY.details);
    const status = await screen.findByRole('status');
    expect(status.textContent).toMatch(/we got your request/);
    expect(status.textContent).toMatch(/call you/);
    await vi.waitFor(() => expect(document.activeElement).toBe(status));
  });

  it('a failed send is announced, focused and not marked sent; retry works', async () => {
    fetchMock.mockImplementationOnce(fail);
    const { user } = setup();
    await fill(user);
    await send(user);
    const failed = await screen.findByText(/could not send your request/);
    await vi.waitFor(() => expect(document.activeElement).toBe(failed));
    expect(localStorage.getItem(SENT_KEY) ?? '{}').toBe('{}');
    await send(user);
    expect(await screen.findByRole('status')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('a network error is treated like a failed send', async () => {
    fetchMock.mockImplementationOnce(() => Promise.reject(new TypeError('offline')));
    const { user } = setup();
    await fill(user);
    await send(user);
    expect(await screen.findByText(/could not send/)).toBeTruthy();
  });

  it('marks the form busy and sends once on a double submit', async () => {
    let release;
    fetchMock.mockImplementation(() => new Promise((r) => (release = () => r({ ok: true }))));
    const { user } = setup();
    await fill(user);
    const form = screen.getByRole('button', { name: /Send my request/ }).closest('form');
    act(() => {
      form.requestSubmit();
      form.requestSubmit();
    });
    expect(form.getAttribute('aria-busy')).toBe('true');
    expect(screen.getByRole('button', { name: /Sending/ }).disabled).toBe(true);
    await act(async () => release());
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('"Send another request" brings the form back', async () => {
    const { user } = setup();
    await fill(user);
    await send(user);
    await user.click(await screen.findByRole('button', { name: 'Send another request' }));
    expect(screen.getByRole('button', { name: /Send my request/ })).toBeTruthy();
  });

  it('the thank-you stays for the same case after a remount, and goes for a changed case', async () => {
    const { user, unmount } = setup();
    await fill(user);
    await send(user);
    await screen.findByRole('status');
    unmount();
    setup();
    expect(screen.getByRole('status')).toBeTruthy();
    cleanup();
    setup({ summary: { ...SUMMARY, details: 'A different case.' } });
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByLabelText(/About your case/).value).toBe('A different case.');
  });

  it('keeps working when storage is blocked', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const { user } = setup();
    await fill(user);
    await user.click(screen.getByRole('checkbox', { name: /Remember/ }));
    await send(user);
    expect(await screen.findByRole('status')).toBeTruthy();
  });
});

describe('fields', () => {
  it('consent time is set on tick, cleared on untick and renewed on retick', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const { user } = setup();
    await fill(user, { consent: false });
    const box = screen.getByRole('checkbox', { name: /I agree/ });
    vi.setSystemTime(new Date('2026-12-06T10:00:00Z'));
    await user.click(box);
    await user.click(box);
    vi.setSystemTime(new Date('2026-12-06T11:00:00Z'));
    await user.click(box);
    await send(user);
    expect(sentBody().get('consentAt')).toBe('2026-12-06T11:00:00.000Z');
    vi.useRealTimers();
  });

  it('unticking consent blocks sending', async () => {
    const { user } = setup();
    await fill(user);
    await user.click(screen.getByRole('checkbox', { name: /I agree/ }));
    await send(user);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('email only is sent as the email channel and thanked accordingly', async () => {
    const { user } = setup();
    await fill(user, { mobile: '' });
    await user.type(screen.getByRole('textbox', { name: /Email/ }), 'ana@example.ph');
    await user.click(screen.getByRole('radio', { name: 'Viber' }));
    await send(user);
    expect(sentBody().get('contactVia')).toBe('email');
    expect((await screen.findByRole('status')).textContent).toMatch(/email you/);
  });

  it('normalizes the mobile number on blur', async () => {
    const { user } = setup();
    await user.type(screen.getByLabelText('Mobile number'), '0917 123-4567');
    await user.tab();
    expect(screen.getByLabelText('Mobile number').value).toBe('09171234567');
  });

  it('follows new answers until edited, then keeps the edit', async () => {
    const { user, rerender } = setup();
    const props = { flowId: 'closure', flowTitle: 'Closing your business' };
    rerender(<LeadForm {...props} summary={{ ...SUMMARY, details: 'Updated case.' }} />);
    const box = screen.getByLabelText(/About your case/);
    expect(box.value).toBe('Updated case.');
    await user.type(box, ' Extra.');
    await user.type(screen.getByLabelText('Your name'), 'Ana');
    rerender(<LeadForm {...props} summary={{ ...SUMMARY, details: 'Newer case.' }} />);
    expect(screen.getByLabelText(/About your case/).value).toBe('Updated case. Extra.');
  });

  it('inputs carry max lengths', () => {
    setup();
    expect(screen.getByLabelText('Your name').maxLength).toBe(100);
    expect(screen.getByLabelText(/About your case/).maxLength).toBe(3000);
  });
});

describe('remember and forget', () => {
  it('saves nothing without Remember', async () => {
    const { user } = setup();
    await fill(user);
    expect(localStorage.getItem(CONTACT_KEY)).toBeNull();
    await send(user);
    await screen.findByRole('status');
    expect(localStorage.getItem(CONTACT_KEY)).toBeNull();
    expect(localStorage.getItem(SENT_KEY)).not.toMatch(/closing my business/i);
  });

  it('with Remember, saves on send, prefills next time and Forget clears it', async () => {
    const { user, unmount } = setup();
    await fill(user);
    await user.click(screen.getByRole('checkbox', { name: /Remember/ }));
    expect(localStorage.getItem(CONTACT_KEY)).toBeNull();
    await send(user);
    await screen.findByRole('status');
    expect(JSON.parse(localStorage.getItem(CONTACT_KEY))).toMatchObject({ name: 'Ana Cruz', mobile: '09171234567' });
    unmount();
    const next = setup({ flowId: 'loa' });
    expect(screen.getByLabelText('Your name').value).toBe('Ana Cruz');
    expect(screen.getByRole('checkbox', { name: /Remember/ }).checked).toBe(true);
    await next.user.click(screen.getByRole('button', { name: /Forget my saved/ }));
    expect(localStorage.getItem(CONTACT_KEY)).toBeNull();
    expect(screen.getByLabelText('Your name').value).toBe('');
  });

  it('unticking Remember before sending removes earlier saved details', async () => {
    localStorage.setItem(CONTACT_KEY, JSON.stringify({ name: 'Old', mobile: '09171234567', savedAt: new Date().toISOString() }));
    const { user } = setup();
    await user.click(screen.getByRole('checkbox', { name: /Remember/ }));
    await user.click(screen.getByRole('checkbox', { name: /I agree/ }));
    await send(user);
    await screen.findByRole('status');
    expect(localStorage.getItem(CONTACT_KEY)).toBeNull();
  });
});

describe('sticky prompt', () => {
  const bar = () => screen.queryByRole('button', { name: 'Get help with this' });

  it('shows only while the form is below the screen', () => {
    setup();
    const io = observers[0];
    io.fire(false, 900);
    expect(bar()).toBeTruthy();
    io.fire(true, 300);
    expect(bar()).toBeNull();
    io.fire(false, -400);
    expect(bar()).toBeNull();
  });

  it('can be dismissed, with a named button', async () => {
    const { user } = setup();
    observers[0].fire(false, 900);
    await user.click(screen.getByRole('button', { name: 'Hide this offer' }));
    expect(bar()).toBeNull();
    observers[0].fire(false, 900);
    expect(bar()).toBeNull();
  });

  it('jumps to the form and focuses the name field, without animation under reduced motion', async () => {
    window.matchMedia = vi.fn(() => ({ matches: true }));
    const { user } = setup();
    observers[0].fire(false, 900);
    await user.click(bar());
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto', block: 'start' });
    expect(document.activeElement).toBe(screen.getByLabelText('Your name'));
  });

  it('scrolls smoothly otherwise', async () => {
    const { user } = setup();
    observers[0].fire(false, 900);
    await user.click(bar());
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
  });

  it('stays hidden when IntersectionObserver is missing', () => {
    delete window.IntersectionObserver;
    setup();
    expect(bar()).toBeNull();
  });

  it('is gone on the thank-you screen', async () => {
    const { user } = setup();
    await fill(user);
    await send(user);
    await screen.findByRole('status');
    expect(bar()).toBeNull();
  });
});
