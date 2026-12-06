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
  it('closure: ₱18,500 above our estimate, and eligible for the 3-day clearance', () => {
    const r = validateBusinessClosureOpenCases(DEFAULT_CLOSURE_STATE);
    expect(r.potentialExtortionOverchargePhp).toBe(18500);
    expect(r.eligibleFor3DayFastTrackClearance).toBe(true);
  });

  it('audit letter: finds 4 defects', () => {
    expect(validateElectronicLOA(DEFAULT_LOA_STATE, '2026-12-06').flags).toHaveLength(4);
  });

  it('fire quote: ₱18,650 above typical store prices for the same quantities', () => {
    expect(auditBfpQuote(DEFAULT_BFP_STATE).estimatedOverchargePhp).toBe(18650);
  });
});

describe('closure penalties', () => {
  const oneCase = (patch, tier = 'MICRO') => ({
    ...DEFAULT_CLOSURE_STATE,
    taxpayerTier: tier,
    allegedOpenCases: [
      {
        caseId: 'A',
        taxForm: '1701Q',
        taxablePeriod: '2024-Q1',
        dueDate: '2024-12-31',
        isFormListedOnCor2303: true,
        isAfterForm1905ClosureFiling: false,
        hasEbirOrEfpsConfirmation: false,
        isZeroNilTransactionPeriod: false,
        rdoQuotedPenaltyPhp: 8500,
        ...patch,
      },
    ],
  });

  it('gives no estimate and no overcharge for a return with tax due', () => {
    const r = validateBusinessClosureOpenCases(oneCase({}));
    expect(r.flaggedCases[0].status).toBe('NEEDS_COMPUTATION');
    expect(r.flaggedCases[0].maxLawfulPenaltyPhp).toBeNull();
    expect(r.flaggedCases[0].flags).toHaveLength(0);
    expect(r.potentialExtortionOverchargePhp).toBe(0);
    expect(r.needsComputationCount).toBe(1);
  });

  it('estimates ₱500 for a micro no-tax-due return and ₱1,000 for a medium one, with no yearly cap', () => {
    expect(validateBusinessClosureOpenCases(oneCase({ isZeroNilTransactionPeriod: true })).totalMaxLawfulPenaltyPhp).toBe(500);
    expect(
      validateBusinessClosureOpenCases(oneCase({ isZeroNilTransactionPeriod: true }, 'MEDIUM')).totalMaxLawfulPenaltyPhp
    ).toBe(1000);
  });

  it('needs assets of ₱8M or less for the 3-day clearance', () => {
    expect(
      validateBusinessClosureOpenCases({ ...DEFAULT_CLOSURE_STATE, assetsWithin8M: false }).eligibleFor3DayFastTrackClearance
    ).toBe(false);
  });
});

describe('audit letter', () => {
  it('does not treat late service as a defect (30-day rule was removed)', () => {
    const r = validateElectronicLOA(
      { ...DEFAULT_LOA_STATE, dateIssued: '2026-01-01', dateServed: '2026-11-10' },
      '2026-12-06'
    );
    expect(r.flags.map((f) => f.ruleId)).not.toContain('LOA-005');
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
