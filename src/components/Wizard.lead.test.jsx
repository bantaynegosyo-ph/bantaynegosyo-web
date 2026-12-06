// @vitest-environment jsdom
// Each check's result screen offers the lead form with its own check name and
// outcome (docs/lead-form-test-plan.md, "Integration > Cross-flow").
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Wizard } from './Wizard.jsx';
import { closureFlow } from '../flows/closure.jsx';
import { loaFlow } from '../flows/loa.jsx';
import { bfpFlow } from '../flows/bfp.jsx';
import { delayFlow } from '../flows/delay.jsx';
import { getTodayIso } from '../lib/engine.js';
import { leadSummary } from '../lib/lead.js';

beforeEach(() => {
  localStorage.clear();
  window.IntersectionObserver = class {
    observe() {}
    disconnect() {}
  };
  window.scrollTo = vi.fn();
  globalThis.fetch = vi.fn(async () => ({ ok: true }));
});
afterEach(cleanup);

describe.each([closureFlow, loaFlow, bfpFlow, delayFlow].map((f) => [f.id, f]))('%s result', (id, flow) => {
  const renderResult = (answers) =>
    render(
      <Wizard
        flow={flow}
        answers={answers}
        setAnswers={() => {}}
        stepIndex={flow.steps(answers, getTodayIso()).length}
        navigate={() => {}}
        onExit={() => {}}
        onRestart={() => {}}
      />
    );

  it('sends the right check, outcome and case summary', async () => {
    const user = userEvent.setup();
    renderResult(flow.example);
    const expected = leadSummary(id, flow.example, getTodayIso());
    expect(screen.getByLabelText(/About your case/).value).toBe(expected.details);
    await user.type(screen.getByLabelText('Your name'), 'Ana');
    await user.type(screen.getByLabelText('Mobile number'), '09171234567');
    await user.click(screen.getByRole('checkbox', { name: /I agree/ }));
    await user.click(screen.getByRole('button', { name: /Send my request/ }));
    const body = new URLSearchParams(globalThis.fetch.mock.calls[0][1].body);
    expect(body.get('check')).toBe(flow.title);
    expect(body.get('outcome')).toBe(expected.outcome);
    expect(body.get('details').match(/Please help me with the next steps/g)).toHaveLength(1);
  });
});

describe('sent state across answers', () => {
  it('restarting with different answers does not reuse the earlier sent mark', async () => {
    const user = userEvent.setup();
    const props = { flow: closureFlow, setAnswers: () => {}, navigate: () => {}, onExit: () => {}, onRestart: () => {} };
    const a = closureFlow.example;
    const { rerender } = render(<Wizard {...props} answers={a} stepIndex={closureFlow.steps(a, getTodayIso()).length} />);
    await user.type(screen.getByLabelText('Your name'), 'Ana');
    await user.type(screen.getByLabelText('Mobile number'), '09171234567');
    await user.click(screen.getByRole('checkbox', { name: /I agree/ }));
    await user.click(screen.getByRole('button', { name: /Send my request/ }));
    expect(await screen.findByRole('status')).toBeTruthy();
    const b = { ...a, precedingYearGrossSalesPhp: 2_000_000 };
    rerender(<Wizard {...props} answers={b} stepIndex={closureFlow.steps(b, getTodayIso()).length} />);
    expect(screen.queryByText(/we got your request/)).toBeNull();
    expect(screen.getByRole('button', { name: /Send my request/ })).toBeTruthy();
  });
});
