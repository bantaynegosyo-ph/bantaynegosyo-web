import { describe, expect, it } from 'vitest';
import { closureFlow } from './closure.jsx';
import { loaFlow } from './loa.jsx';
import { bfpFlow } from './bfp.jsx';
import { delayFlow } from './delay.jsx';
import { firstUnanswered, normalizeAnswers, stepError } from '../lib/steps.js';

const TODAY = '2026-12-06';
const FLOWS = [closureFlow, loaFlow, bfpFlow, delayFlow];
const stepsOf = (flow, a) => flow.steps(a, TODAY);
const step = (flow, a, id) => stepsOf(flow, a).find((s) => s.id === id);

describe.each(FLOWS.map((f) => [f.id, f]))('%s flow', (_, flow) => {
  it('sample case answers every question validly', () => {
    const a = flow.example;
    expect(firstUnanswered(stepsOf(flow, a), a)).toBe(stepsOf(flow, a).length);
  });

  it('blank answers cannot reach the result', () => {
    // The first required question (some flows open with an optional one).
    const steps = stepsOf(flow, flow.initial);
    expect(firstUnanswered(steps, flow.initial)).toBe(steps.findIndex((s) => s.required !== false));
  });

  it('broken saved data falls back to a safe starting point', () => {
    for (const junk of [null, 42, 'x', [], { quotedItems: 'x', allegedOpenCases: {}, taxableYearsCovered: null }]) {
      const a = normalizeAnswers(flow.initial, junk, flow.normalize);
      expect(() => stepsOf(flow, a)).not.toThrow();
    }
  });
});

describe('number checks', () => {
  const bfp = { ...bfpFlow.example };
  const setQty = (qty, price = 1000) => ({
    ...bfp,
    quotedItems: bfp.quotedItems.map((q, i) => (i === 0 ? { ...q, quotedQty: qty, quotedUnitPricePhp: price } : q)),
  });

  it('fire quote: quantity must be a whole number of at least 1', () => {
    for (const bad of [0, -1, 1.5]) {
      const a = setQty(bad);
      expect(stepError(step(bfpFlow, a, 'EXT-10LB-ABC-qty'), a)).not.toBeNull();
      expect(firstUnanswered(stepsOf(bfpFlow, a), a)).toBeLessThan(stepsOf(bfpFlow, a).length);
    }
    const ok = setQty(2);
    expect(stepError(step(bfpFlow, ok, 'EXT-10LB-ABC-qty'), ok)).toBeNull();
  });

  it('fire quote: price must be more than ₱0', () => {
    for (const bad of [0, -100]) {
      const a = setQty(2, bad);
      expect(stepError(step(bfpFlow, a, 'EXT-10LB-ABC-price'), a)).not.toBeNull();
    }
  });

  it('closure: sales and quoted amounts cannot be negative, but 0 is allowed', () => {
    const neg = { ...closureFlow.example, precedingYearGrossSalesPhp: -5 };
    expect(stepError(step(closureFlow, neg, 'sales'), neg)).not.toBeNull();
    const zero = { ...closureFlow.example, precedingYearGrossSalesPhp: 0 };
    expect(stepError(step(closureFlow, zero, 'sales'), zero)).toBeNull();
  });
});

describe('dates', () => {
  it('delay: a submission date in the future is rejected', () => {
    const a = { ...delayFlow.example, dateSubmitted: '2027-01-05' };
    expect(stepError(step(delayFlow, a, 'date'), a)).toMatch(/future/);
  });

  it('audit letter: received before issued is rejected', () => {
    const a = { ...loaFlow.example, dateServed: '2026-09-01' };
    expect(firstUnanswered(stepsOf(loaFlow, a), a)).toBe(
      stepsOf(loaFlow, a).findIndex((s) => s.id === 'served')
    );
  });
});

describe('answers that no longer apply', () => {
  it('audit letter: switching off “replacement” clears the scope answer', () => {
    let a = { ...loaFlow.example, isReplacementEla: true, replacementMaintainsExactScope: false };
    a = step(loaFlow, a, 'replacement').set(a, false);
    expect(a.replacementMaintainsExactScope).toBe(true);
  });

  it('audit letter: removing the chosen officer sends the person back to that question', () => {
    const a = { ...loaFlow.example, examinerIsOther: false, examiningOfficerName: 'Ghost', namedOfficersOnEla: ['A'] };
    const steps = stepsOf(loaFlow, a);
    expect(firstUnanswered(steps, a)).toBe(steps.findIndex((s) => s.id === 'examiner'));
  });

  it('audit letter: un-selecting a year drops it from “already audited”', () => {
    let a = { ...loaFlow.example, taxableYearsCovered: [2022, 2023], priorCompletedAuditYears: [2023] };
    a = step(loaFlow, a, 'years').set(a, [2022]);
    expect(a.priorCompletedAuditYears).toEqual([]);
  });

  it('audit letter: taking the chosen officer off the list clears the examiner answer', () => {
    let a = { ...loaFlow.example, examinerIsOther: false, examiningOfficerName: 'A', namedOfficersOnEla: ['A', 'B'] };
    a = step(loaFlow, a, 'named').set(a, ['B']);
    expect(a.examiningOfficerName).toBe('');
    a = step(loaFlow, a, 'named').set(a, ['B', 'C']);
    expect(a.namedOfficersOnEla).toEqual(['B', 'C']);
  });

  it('audit letter: picking a named officer after “someone else” drops the typed name', () => {
    let a = { ...loaFlow.example, examinerIsOther: true, examiningOfficerName: 'Typed' };
    a = step(loaFlow, a, 'examiner').set(a, a.namedOfficersOnEla[0]);
    expect(a).toMatchObject({ examinerIsOther: false, examiningOfficerName: a.namedOfficersOnEla[0] });
    expect(stepsOf(loaFlow, a).some((s) => s.id === 'examinerName')).toBe(false);
  });

  it('closure: fewer open cases drops the extra case answers', () => {
    let a = closureFlow.example;
    a = step(closureFlow, a, 'count').set(a, 2);
    expect(a.allegedOpenCases).toHaveLength(2);
  });

  it('fire quote: unknown or duplicate saved items are dropped', () => {
    const a = normalizeAnswers(
      bfpFlow.initial,
      { quotedItems: [{ itemCode: 'NOPE' }, { itemCode: 'EXIT-SIGN' }, { itemCode: 'EXIT-SIGN' }, 'x'] },
      bfpFlow.normalize
    );
    expect(a.quotedItems.map((q) => q.itemCode)).toEqual(['EXIT-SIGN']);
  });
});
