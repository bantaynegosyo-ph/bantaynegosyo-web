import { describe, expect, it } from 'vitest';
import { hashFor, isUntouched, parseHash, resolveStep, resumeStep, RESULT } from './routes.js';
import { loaFlow } from '../flows/loa.jsx';
import { closureFlow } from '../flows/closure.jsx';

const FLOWS = ['closure', 'loa', 'bfp', 'delay'];
const TODAY = '2026-12-06';

describe('parseHash', () => {
  it.each([
    ['', { page: '' }],
    ['#/', { page: '' }],
    ['#/offices', { page: 'offices' }],
    ['#/loa', { page: 'loa', step: 0 }],
    ['#/loa/3', { page: 'loa', step: 3 }],
    ['#/loa/result', { page: 'loa', step: RESULT }],
    ['#/loa/-1', { page: 'loa', step: 0 }],
    ['#/loa/foo', { page: 'loa', step: 0 }],
    ['#/loa/1e3', { page: 'loa', step: 0 }],
    ['#/loa/2/extra', { page: 'loa', step: 2 }],
    ['#/nope/2', { page: '' }],
    ['#/__proto__', { page: '' }],
  ])('%s', (hash, expected) => {
    expect(parseHash(hash, FLOWS)).toEqual(expected);
  });

  it('round-trips through hashFor', () => {
    expect(hashFor('', undefined, 0)).toBe('#/');
    expect(hashFor('offices', undefined, 0)).toBe('#/offices');
    expect(hashFor('loa', 4, 12)).toBe('#/loa/4');
    expect(hashFor('loa', 12, 12)).toBe('#/loa/result');
  });
});

describe('resolveStep', () => {
  const steps = (a) => loaFlow.steps(a, TODAY);

  it('a result link with blank answers opens the first question needing an answer', () => {
    const a = loaFlow.initial;
    expect(resolveStep(steps(a), a, RESULT)).toBe(1);
  });

  it('a result link with complete answers opens the result', () => {
    const a = loaFlow.example;
    expect(resolveStep(steps(a), a, RESULT)).toBe(steps(a).length);
  });

  it('a step past the end opens the result, never an empty screen', () => {
    const a = loaFlow.example;
    expect(resolveStep(steps(a), a, 999)).toBe(steps(a).length);
  });

  it('an old result entry in history shows a question once an answer becomes invalid', () => {
    const a = { ...loaFlow.example, dateServed: '2026-01-01' };
    const i = resolveStep(steps(a), a, RESULT);
    expect(steps(a)[i].id).toBe('served');
  });
});

describe('resumeStep (saved by question id)', () => {
  const steps = (a) => loaFlow.steps(a, TODAY);

  it('returns to the same question after a conditional question appears before it', () => {
    let a = { ...loaFlow.example, isReplacementEla: false };
    const before = steps(a).findIndex((s) => s.id === 'issued');
    a = { ...a, isReplacementEla: true };
    const i = resumeStep(steps(a), a, 'issued');
    expect(steps(a)[i].id).toBe('issued');
    expect(i).toBe(before + 1);
  });

  it('falls back to the first unanswered question for an unknown or old saved value', () => {
    const a = loaFlow.initial;
    expect(resumeStep(steps(a), a, 7)).toBe(1);
    expect(resumeStep(steps(a), a, 'gone')).toBe(1);
  });

  it('remembers the result', () => {
    const a = loaFlow.example;
    expect(resumeStep(steps(a), a, RESULT)).toBe(steps(a).length);
  });
});

describe('isUntouched', () => {
  it('ignores key order', () => {
    const reordered = Object.fromEntries(Object.entries(closureFlow.initial).reverse());
    expect(isUntouched(closureFlow.initial, reordered)).toBe(true);
  });

  it('sees a real answer', () => {
    expect(isUntouched(closureFlow.initial, { ...closureFlow.initial, taxpayerTier: 'MICRO' })).toBe(false);
  });
});
