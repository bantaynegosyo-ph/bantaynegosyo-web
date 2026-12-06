import { describe, expect, it } from 'vitest';
import {
  addWorkingDays,
  auditBfpQuote,
  calculateWorkingDaysElapsed,
  DEFAULT_BFP_STATE,
  DEFAULT_CLOSURE_STATE,
  DEFAULT_LOA_STATE,
  DEFAULT_SLA_FILINGS,
  generateArtaComplaintText,
  generateLoaObjectionLetter,
  validateBusinessClosureOpenCases,
  validateElectronicLOA,
} from './engine.js';

describe('working days', () => {
  it('skips weekends and Bonifacio Day', () => {
    expect(calculateWorkingDaysElapsed('2026-11-16', '2026-12-06')).toBe(13);
  });

  it('finds the deadline date, skipping Christmas holidays and the weekend', () => {
    expect(addWorkingDays('2026-11-16', 3)).toBe('2026-11-19');
    expect(addWorkingDays('2026-12-23', 1)).toBe('2026-12-28');
  });

  it('agrees with the elapsed count', () => {
    const deadline = addWorkingDays('2026-11-16', 7);
    expect(calculateWorkingDaysElapsed('2026-11-16', deadline)).toBe(7);
  });
});

describe('rule engines on the sample cases', () => {
  it('closure: flags ₱18,500 of overcharges', () => {
    const r = validateBusinessClosureOpenCases(DEFAULT_CLOSURE_STATE);
    expect(r.potentialExtortionOverchargePhp).toBe(18500);
    expect(r.eligibleFor3DayFastTrackClearance).toBe(true);
  });

  it('audit letter: finds 5 defects', () => {
    expect(validateElectronicLOA(DEFAULT_LOA_STATE, '2026-12-06').flags).toHaveLength(5);
  });

  it('fire quote: flags ₱25,150 of overcharges', () => {
    expect(auditBfpQuote(DEFAULT_BFP_STATE).estimatedOverchargePhp).toBe(25150);
  });
});

describe('generated letters', () => {
  it('do not claim any other organisation’s name', () => {
    const loa = validateElectronicLOA(DEFAULT_LOA_STATE, '2026-12-06');
    const letters = [
      generateLoaObjectionLetter(DEFAULT_LOA_STATE, loa, '2026-12-06'),
      generateArtaComplaintText(DEFAULT_SLA_FILINGS[0], '2026-12-06'),
    ];
    for (const text of letters) expect(text).not.toMatch(/BetterGov/i);
  });
});
