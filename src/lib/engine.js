// Statutory rules, Philippine holidays and benchmarks used by every check.
// Everything here is pure and runs only in the browser.

import holidayData from './ph-holidays.json';

// ============================================================================
// 1. STATUTORY CONSTANTS, PHILIPPINE HOLIDAYS & BENCHMARKS (2026)
// ============================================================================

// Regular holidays and special (non-working) days, kept in ph-holidays.json.
// Special (working) days, such as the EDSA anniversary, are working days and
// are left out. Eid'l Fitr and Eid'l Adha are proclaimed separately each year,
// a few days before each falls. A daily GitHub Action
// (.github/workflows/holiday-sync.yml) compares this list with BetterGov.ph
// and opens a pull request when they differ; check each change against the
// proclamation in the Official Gazette before merging.
export const PH_NON_WORKING_DAYS = new Set(holidayData.days.map((d) => d.date));

// Formats a Date as YYYY-MM-DD using the user's local calendar date.
// (toISOString() would convert to UTC first, which shifts the date by one
// day for users east of UTC, such as in the Philippines.)
export function toLocalIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayIso() {
  return toLocalIsoDate(new Date());
}

// Rough typical store prices for each item. These are estimates, not legal
// limits and not DTI figures: DTI publishes no price list for fire safety
// equipment. Replace them with a dated survey of at least two stores (see
// bfp-price-benchmarks in rule-sources.js) before relying on them.
export const BFP_BENCHMARKS = {
  'EXT-10LB-ABC': {
    code: 'EXT-10LB-ABC',
    name: '10-lb ABC Dry Chemical Fire Extinguisher',
    typicalPricePhp: 1850,
    unitLabel: 'units',
  },
  'EMERG-LIGHT': {
    code: 'EMERG-LIGHT',
    name: 'Twin-Head LED Emergency Light (Rechargeable)',
    typicalPricePhp: 950,
    unitLabel: 'units',
  },
  'EXIT-SIGN': {
    code: 'EXIT-SIGN',
    name: 'Illuminated LED EXIT Sign',
    typicalPricePhp: 850,
    unitLabel: 'units',
  },
  'SMOKE-DET': {
    code: 'SMOKE-DET',
    name: 'Standalone Photoelectric Smoke Detector',
    typicalPricePhp: 650,
    unitLabel: 'units',
  },
};

export const INITIAL_HEATMAP_OFFICES = [
  {
    office_id: 'BIR-RDO-053B',
    agency: 'BIR',
    office_name: 'BIR RDO No. 053B – Muntinlupa / Las Piñas Area',
    psgc: '137603000',
    sample_size: 34,
    statutory_sla_days: 3,
    median_actual_days: 22,
    sla_breach_rate: 85,
    top_flags: [
      { label: 'Bogus Open Cases on Closure', share: 68 },
      { label: 'Unexplained Routing Loop', share: 24 },
    ],
  },
  {
    office_id: 'BIR-RDO-044',
    agency: 'BIR',
    office_name: 'BIR RDO No. 044 – Taguig / Pateros',
    psgc: '137607000',
    sample_size: 41,
    statutory_sla_days: 7,
    median_actual_days: 29,
    sla_breach_rate: 78,
    top_flags: [
      { label: 'Multi-Year / Defective eLA', share: 54 },
      { label: 'Inflated Compromise Quote', share: 31 },
    ],
  },
  {
    office_id: 'BFP-LAS-PINAS',
    agency: 'BFP',
    office_name: 'BFP Las Piñas City Central Fire Station',
    psgc: '137601000',
    sample_size: 27,
    statutory_sla_days: 3,
    median_actual_days: 14,
    sla_breach_rate: 74,
    top_flags: [
      { label: 'Accredited Supplier Steering', share: 72 },
      { label: 'Over-spec Extinguisher Demand', share: 19 },
    ],
  },
  {
    office_id: 'LGU-LAS-PINAS-BPLO',
    agency: 'LGU',
    office_name: 'Las Piñas City Hall – BPLO & Sanitary',
    psgc: '137601000',
    sample_size: 52,
    statutory_sla_days: 3,
    median_actual_days: 6,
    sla_breach_rate: 38,
    top_flags: [
      { label: 'Sanitary / Grease Trap Hold', share: 45 },
      { label: 'Queue / Re-assessment Delay', share: 29 },
    ],
  },
  {
    office_id: 'BIR-RDO-039',
    agency: 'BIR',
    office_name: 'BIR RDO No. 039 – South Quezon City',
    psgc: '137404000',
    sample_size: 63,
    statutory_sla_days: 3,
    median_actual_days: 19,
    sla_breach_rate: 81,
    top_flags: [
      { label: 'eBIRForms Sync Lag Flagged Unfiled', share: 59 },
      { label: 'Unnamed Examiner Audit', share: 27 },
    ],
  },
  {
    office_id: 'BFP-MAKATI',
    agency: 'BFP',
    office_name: 'BFP Makati City Fire District',
    psgc: '137602000',
    sample_size: 48,
    statutory_sla_days: 3,
    median_actual_days: 16,
    sla_breach_rate: 79,
    top_flags: [
      { label: '200%+ Extinguisher Markup Quote', share: 65 },
      { label: 'Delayed FSIC Release', share: 28 },
    ],
  },
];

// ============================================================================
// 2. EXAMPLE CASES (used by "Try an example")
// ============================================================================

export const DEFAULT_CLOSURE_STATE = {
  taxpayerTier: 'MICRO',
  precedingYearGrossSalesPhp: 1850000,
  form1905SubmissionDate: '2026-11-12',
  assetsWithin8M: true,
  hasActivePendingLoa: false,
  allegedOpenCases: [
    {
      caseId: 'OC-101',
      taxForm: '2551Q',
      taxablePeriod: '2023-Q2',
      dueDate: '2023-07-25',
      isFormListedOnCor2303: false, // Bogus: Taxpayer is 8% income tax option, 2551Q not on COR!
      isAfterForm1905ClosureFiling: false,
      hasEbirOrEfpsConfirmation: false,
      isZeroNilTransactionPeriod: true,
      rdoQuotedPenaltyPhp: 5000,
    },
    {
      caseId: 'OC-102',
      taxForm: '1701Q',
      taxablePeriod: '2024-Q1',
      dueDate: '2024-05-15',
      isFormListedOnCor2303: true,
      isAfterForm1905ClosureFiling: false,
      hasEbirOrEfpsConfirmation: true, // Bogus: Filed on time via eBIRForms, sync lag only!
      isZeroNilTransactionPeriod: false,
      rdoQuotedPenaltyPhp: 8500,
    },
    {
      caseId: 'OC-103',
      taxForm: '0619E',
      taxablePeriod: '2024-03',
      dueDate: '2024-04-10',
      isFormListedOnCor2303: true,
      isAfterForm1905ClosureFiling: false,
      hasEbirOrEfpsConfirmation: false,
      isZeroNilTransactionPeriod: true, // Legitimate unfiled NIL return, but RDO overquoted!
      rdoQuotedPenaltyPhp: 3000, // Estimate for MICRO is P500 (50% of the P1,000 minimum, EOPT)
    },
    {
      caseId: 'OC-104',
      taxForm: '0619E',
      taxablePeriod: '2024-04',
      dueDate: '2024-05-10',
      isFormListedOnCor2303: true,
      isAfterForm1905ClosureFiling: false,
      hasEbirOrEfpsConfirmation: false,
      isZeroNilTransactionPeriod: true,
      rdoQuotedPenaltyPhp: 3000,
    },
  ],
};

export const DEFAULT_LOA_STATE = {
  elaSerialNumber: 'eLA202600048192',
  hasOfficialHeaderLabel: true,
  hasApprovingOfficialSignature: true,
  taxableYearsCovered: [2022, 2023, 2024],
  dateIssued: '2026-10-01',
  dateServed: '2026-11-10',
  examiningOfficerName: 'RO Juanito Santos',
  namedOfficersOnEla: ['RO Maria Clara Reyes', 'GS Carlos Mendoza'],
  isReplacementEla: false,
  replacementMaintainsExactScope: true,
  priorCompletedAuditYears: [2023],
  hasValidSignedWaiver: false,
  allegesFraudOr30PctUnderdeclaration: false,
};

export const DEFAULT_BFP_STATE = {
  floorAreaSqm: 65,
  occupancyType: 'MERCANTILE',
  quotedItems: [
    {
      id: 'BFP-Q1',
      itemCode: 'EXT-10LB-ABC',
      quotedQty: 4,
      quotedUnitPricePhp: 4800,
    },
    {
      id: 'BFP-Q2',
      itemCode: 'EMERG-LIGHT',
      quotedQty: 3,
      quotedUnitPricePhp: 2400,
    },
    {
      id: 'BFP-Q3',
      itemCode: 'EXIT-SIGN',
      quotedQty: 2,
      quotedUnitPricePhp: 2100,
    },
  ],
};

export const DEFAULT_SLA_FILINGS = [
  {
    id: 'SLA-2026-01',
    agency: 'BIR',
    officeName: 'BIR RDO No. 053B – Muntinlupa / Las Piñas',
    transactionTitle: 'Application for Business Closure / Tax Clearance (Form 1905)',
    complexity: 'SIMPLE',
    statutoryDays: 3,
    dateSubmitted: '2026-11-12',
    receivingRef: 'RDO053B-1905-2026-8841',
    officerName: 'CSS / Assessment Receiving Desk',
  },
  {
    id: 'SLA-2026-02',
    agency: 'BFP',
    officeName: 'BFP Las Piñas City Central Fire Station',
    transactionTitle: 'Fire Safety Inspection Certificate (FSIC) Renewal',
    complexity: 'SIMPLE',
    statutoryDays: 3,
    dateSubmitted: '2026-11-18',
    receivingRef: 'FSIC-LP-2026-1109',
    officerName: 'FSES Inspector on Duty',
  },
];

// ============================================================================
// 3. DETERMINISTIC COMPLIANCE & STATUTORY VALIDATION ENGINES
// ============================================================================

export function validateBusinessClosureOpenCases(input) {
  const overallFlags = [];

  // Only returns with no tax due get an estimate: the ₱1,000 minimum
  // compromise penalty in RMO 7-2015, halved for micro and small taxpayers
  // under RA 11976 (EOPT) and RR 6-2024. A return with tax due also owes the
  // tax, a surcharge and interest, which this tool cannot compute, so it gets
  // no estimate. (The ₱1,000 / ₱25,000-a-year figures for information returns
  // are a different penalty and do not apply here.)
  const isMicroOrSmall = input.taxpayerTier === 'MICRO' || input.taxpayerTier === 'SMALL';
  const nilReturnEstimatePhp = isMicroOrSmall ? 500 : 1000;

  const flaggedCases = input.allegedOpenCases.map((oc) => {
    const caseFlags = [];

    if (!oc.isFormListedOnCor2303) {
      caseFlags.push({
        ruleId: 'CLO-001',
        severity: 'EXTORTION_RED_FLAG',
        title: `Unregistered Tax Form Flagged (${oc.taxForm})`,
        explanation: `Form ${oc.taxForm} is not listed on your Certificate of Registration (Form 2303). You have zero legal obligation to file it.`,
        legalBasis: 'BIR RMC No. 47-2026; NIRC Sec. 236',
        recommendedAction:
          'Present original Form 2303 to Client Support Section (CSS) and demand immediate deletion of this bogus open case.',
      });
    }

    if (oc.hasEbirOrEfpsConfirmation) {
      caseFlags.push({
        ruleId: 'CLO-002',
        severity: 'EXTORTION_RED_FLAG',
        title: `Filed Return Falsely Tagged as Unfiled (${oc.taxForm} – ${oc.taxablePeriod})`,
        explanation:
          'You hold an electronic filing confirmation receipt. This is a BIR ITS/IRIS database sync issue, not a taxpayer violation.',
        legalBasis: 'BIR RMC No. 47-2026',
        recommendedAction:
          'Submit a printed copy of the eBIRForms email confirmation or eFPS FRN for free administrative data-fix.',
      });
    }

    if (oc.isAfterForm1905ClosureFiling) {
      caseFlags.push({
        ruleId: 'CLO-003',
        severity: 'EXTORTION_RED_FLAG',
        title: `Post-Closure Filing Demand (${oc.taxablePeriod})`,
        explanation:
          'Periodic filing obligations cease once Form 1905 (Application for Registration Cancellation) is officially received by the RDO.',
        legalBasis: 'BIR RMC No. 47-2026',
        recommendedAction:
          'Present your stamped receiving copy of BIR Form 1905 to cancel post-cessation open cases.',
      });
    }

    const isBogus = caseFlags.length > 0;
    const needsComputation = !isBogus && !oc.isZeroNilTransactionPeriod;
    // null when the tool cannot estimate the amount (a return with tax due).
    let maxLawfulPenaltyPhp = isBogus ? 0 : null;

    if (!isBogus && !needsComputation) {
      maxLawfulPenaltyPhp = nilReturnEstimatePhp;

      if (Number(oc.rdoQuotedPenaltyPhp) > maxLawfulPenaltyPhp) {
        caseFlags.push({
          ruleId: 'CLO-004',
          severity: 'CHECK_AMOUNT',
          title: 'Quoted penalty is higher than our estimate',
          explanation: `The BIR quoted ₱${Number(oc.rdoQuotedPenaltyPhp).toLocaleString()} for a return with no tax due. The minimum compromise penalty for this is ₱1,000${isMicroOrSmall ? ', halved to ₱500 for micro and small taxpayers' : ''}. A higher amount may be correct, but you can ask how it was computed.`,
          legalBasis: 'RMO No. 7-2015; RA 11976 (Ease of Paying Taxes Act); RR No. 6-2024',
          recommendedAction:
            'Ask for the computation in writing on BIR Form 0605, and pay only through an authorized bank or official e-payment channel.',
        });
      }
    }

    return {
      caseId: oc.caseId,
      taxForm: oc.taxForm,
      taxablePeriod: oc.taxablePeriod,
      status: isBogus ? 'BOGUS_REMOVE_IMMEDIATELY' : needsComputation ? 'NEEDS_COMPUTATION' : 'LEGITIMATE_UNFILED',
      maxLawfulPenaltyPhp,
      quotedOverchargePhp:
        maxLawfulPenaltyPhp === null ? 0 : Math.max(0, Number(oc.rdoQuotedPenaltyPhp) - maxLawfulPenaltyPhp),
      flags: caseFlags,
    };
  });

  // RMC 47-2026: no mandatory audit and a 3-working-day tax clearance when
  // preceding-year gross sales are ₱3M or less AND gross assets are ₱8M or
  // less, and there is no pending audit under an LOA.
  const eligibleFor3DayFastTrackClearance =
    Number(input.precedingYearGrossSalesPhp) <= 3000000 &&
    input.assetsWithin8M === true &&
    !input.hasActivePendingLoa;

  if (eligibleFor3DayFastTrackClearance) {
    overallFlags.push({
      ruleId: 'CLO-005',
      severity: 'FAST_TRACK_ELIGIBLE',
      title: 'Eligible for 3-Working-Day Tax Clearance (No Mandatory Audit)',
      explanation:
        'Because preceding-year gross sales do not exceed ₱3,000,000, gross assets do not exceed ₱8,000,000, and no audit is pending, you are not subject to a mandatory audit, and the Tax Clearance should be issued within 3 working days after complete documents are submitted and any outstanding liabilities are paid.',
      legalBasis: 'BIR RMC No. 47-2026',
      recommendedAction:
        'Count 3 working days from complete submission (and payment of any amounts owed); escalate to ARTA if it is late.',
    });
  }

  const totalQuotedPenaltyPhp = input.allegedOpenCases.reduce(
    (sum, c) => sum + Number(c.rdoQuotedPenaltyPhp || 0),
    0
  );
  // Totals cover only the cases the tool can estimate.
  const estimable = flaggedCases.filter((c) => c.maxLawfulPenaltyPhp !== null);
  const estimableQuotedPhp = estimable.reduce(
    (sum, c) => sum + Number(input.allegedOpenCases.find((o) => o.caseId === c.caseId)?.rdoQuotedPenaltyPhp || 0),
    0
  );
  const totalMaxLawfulPenaltyPhp = estimable.reduce((sum, c) => sum + c.maxLawfulPenaltyPhp, 0);

  return {
    eligibleFor3DayFastTrackClearance,
    flaggedCases,
    totalQuotedPenaltyPhp,
    totalMaxLawfulPenaltyPhp,
    estimableQuotedPhp,
    needsComputationCount: flaggedCases.length - estimable.length,
    potentialExtortionOverchargePhp: Math.max(0, estimableQuotedPhp - totalMaxLawfulPenaltyPhp),
    overallFlags,
  };
}

export function validateElectronicLOA(loa, evaluationDateIso = getTodayIso()) {
  const flags = [];

  if (!loa.hasOfficialHeaderLabel || !loa.hasApprovingOfficialSignature || !loa.elaSerialNumber.trim()) {
    flags.push({
      ruleId: 'LOA-000',
      severity: 'FATAL_DEFECT',
      title: 'Missing Mandatory eLA Formalities or Approving E-Signature',
      explanation:
        'A valid eLA must carry a system-generated serial number, approving official signature, and the exact RMO 1-2026 full examination header.',
      legalBasis: 'NIRC Sec. 6(A) & 13; BIR RMO No. 1-2026',
      recommendedAction:
        'Verify the eLA serial number directly with the Office of the Regional Director / ACIR before surrendering any books.',
    });
  }

  if (loa.taxableYearsCovered.length > 1 && !loa.isReplacementEla) {
    flags.push({
      ruleId: 'LOA-001',
      severity: 'FATAL_DEFECT',
      title: `Single-Taxable-Year Limit Violated (${loa.taxableYearsCovered.join(', ')})`,
      explanation:
        'Under the 2026 Single-Instance Audit Framework, newly issued eLAs are strictly restricted to covering a single (1) taxable year.',
      legalBasis: 'BIR RMO No. 1-2026 / RMC No. 14-2026',
      recommendedAction:
        'File a formal written objection citing RMO 1-2026 and demand issuance of a compliant single-year eLA.',
    });
  }

  const normalizedNamed = loa.namedOfficersOnEla.map((n) => n.trim().toLowerCase());
  const isOfficerAuthorized =
    loa.examiningOfficerName.trim() !== '' &&
    normalizedNamed.includes(loa.examiningOfficerName.trim().toLowerCase());

  if (!isOfficerAuthorized) {
    flags.push({
      ruleId: 'LOA-002',
      severity: 'FATAL_DEFECT',
      title: `Unauthorized Revenue Officer (${loa.examiningOfficerName || 'Unnamed'})`,
      explanation:
        'Only revenue officers explicitly named on the eLA or an officially issued Replacement eLA may conduct the examination.',
      legalBasis: "NIRC Sec. 13; CIR v. McDonald's Philippines Realty Corp. (G.R. No. 242670)",
      recommendedAction:
        'Decline document submission to unnamed officers until a formal Replacement eLA naming them is served.',
    });
  }

  if (loa.isReplacementEla && !loa.replacementMaintainsExactScope) {
    flags.push({
      ruleId: 'LOA-002B',
      severity: 'FATAL_DEFECT',
      title: 'Improper Expansion of Scope via Replacement eLA',
      explanation:
        'A Replacement eLA may only preserve existing audit authority upon officer reassignment; it cannot add new tax types or taxable years.',
      legalBasis: 'BIR RMC No. 14-2026 Sec. V(D)',
      recommendedAction:
        'Contest any expanded taxable periods or tax types added under the guise of a Replacement eLA.',
    });
  }

  const duplicateYears = loa.taxableYearsCovered.filter((yr) =>
    loa.priorCompletedAuditYears.includes(yr)
  );
  if (duplicateYears.length > 0 && !loa.allegesFraudOr30PctUnderdeclaration) {
    flags.push({
      ruleId: 'LOA-003',
      severity: 'FATAL_DEFECT',
      title: `Duplicate Audit for Already-Examined Year(s): ${duplicateYears.join(', ')}`,
      explanation:
        'Books of accounts may be examined only once per taxable year unless prima facie fraud or >30% underdeclaration is established.',
      legalBasis: 'NIRC Sec. 235 (Once-a-Year Examination Rule)',
      recommendedAction:
        'Invoke Section 235 in writing and attach your prior Termination Letter / Certificate of No Liability.',
    });
  }

  const evalTime = new Date(evaluationDateIso).getTime();
  const prescribedYears = loa.taxableYearsCovered.filter((yr) => {
    // Annual income tax return due April 15 of following year
    const dueDate = new Date(`${yr + 1}-04-15`);
    const threeYearsLater = new Date(dueDate);
    threeYearsLater.setFullYear(dueDate.getFullYear() + 3);
    return evalTime > threeYearsLater.getTime();
  });

  if (
    prescribedYears.length > 0 &&
    !loa.hasValidSignedWaiver &&
    !loa.allegesFraudOr30PctUnderdeclaration
  ) {
    flags.push({
      ruleId: 'LOA-004',
      severity: 'FATAL_DEFECT',
      title: `3-Year Prescriptive Period Expired for Year(s): ${prescribedYears.join(', ')}`,
      explanation:
        'The BIR’s ordinary 3-year window to assess internal revenue taxes has lapsed without a valid Waiver of Statute of Limitations.',
      legalBasis: 'NIRC Sec. 203',
      recommendedAction:
        'Do NOT sign a backdated waiver. Assert prescription as a complete legal bar to assessment.',
    });
  }

  // There is no longer a 30-day service rule: RAMO 1-2000's 30-day provision
  // was deleted, and RMC 82-2022 says late service is not a ground to refuse
  // or question an eLA. So the issue and service dates are not checked.

  return {
    isLegallyValid: flags.length === 0,
    flags,
  };
}

export function calculateWorkingDaysElapsed(startDateIso, endDateIso = getTodayIso()) {
  if (!startDateIso) return 0;
  const start = new Date(startDateIso + 'T00:00:00');
  const end = new Date(endDateIso + 'T00:00:00');
  if (end <= start) return 0;

  let workingDays = 0;
  const cursor = new Date(start);
  while (cursor < end) {
    cursor.setDate(cursor.getDate() + 1);
    const dayOfWeek = cursor.getDay();
    const isoStr = toLocalIsoDate(cursor);
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const isHoliday = PH_NON_WORKING_DAYS.has(isoStr);
    if (!isWeekend && !isHoliday) {
      workingDays++;
    }
  }
  return workingDays;
}

// Compares each quoted unit price with a rough typical store price. It does
// not judge quantities: the Fire Code ties those to the building's occupancy,
// layout and hazards, which this tool does not know.
export function auditBfpQuote(bfpState) {
  let totalQuotedPhp = 0;
  let totalTypicalPhp = 0;

  const evaluatedItems = bfpState.quotedItems.map((item) => {
    const bench = BFP_BENCHMARKS[item.itemCode] || BFP_BENCHMARKS['EXT-10LB-ABC'];
    const quotedQty = Number(item.quotedQty) || 0;
    const quotedUnit = Number(item.quotedUnitPricePhp) || 0;

    const lineQuotedTotal = quotedQty * quotedUnit;
    const lineTypicalTotal = quotedQty * bench.typicalPricePhp;
    const unitMarkupPct =
      bench.typicalPricePhp > 0
        ? Math.round(((quotedUnit - bench.typicalPricePhp) / bench.typicalPricePhp) * 100)
        : 0;

    totalQuotedPhp += lineQuotedTotal;
    totalTypicalPhp += lineTypicalTotal;

    return {
      ...item,
      benchmark: bench,
      lineQuotedTotal,
      lineTypicalTotal,
      unitMarkupPct,
      isPriceInflated: unitMarkupPct > 20,
    };
  });

  return {
    evaluatedItems,
    totalQuotedPhp,
    totalTypicalPhp,
    estimatedOverchargePhp: Math.max(0, totalQuotedPhp - totalTypicalPhp),
  };
}

// ============================================================================
// 5. DOCUMENT GENERATORS
// ============================================================================

export function generateLoaObjectionLetter(loaState, loaResult, today = getTodayIso()) {
  const defectBullets = loaResult.flags
    .map(
      (f, i) =>
        `${i + 1}. [${f.ruleId}] ${f.title.toUpperCase()}\n   Legal Basis: ${f.legalBasis}\n   Details: ${f.explanation}`
    )
    .join('\n\n');

  return `REPUBLIC OF THE PHILIPPINES
BUREAU OF INTERNAL REVENUE
OFFICE OF THE REGIONAL DIRECTOR / REVENUE DISTRICT OFFICE

Date: ${today}

SUBJECT: FORMAL NOTICE OF OBJECTION AND REQUEST FOR CANCELLATION OF DEFECTIVE ELECTRONIC LETTER OF AUTHORITY (eLA No. ${loaState.elaSerialNumber})

Sir/Madam:

We write in response to Electronic Letter of Authority (eLA) No. ${loaState.elaSerialNumber}, dated ${loaState.dateIssued} and served on ${loaState.dateServed}, purportedly covering taxable year(s) ${loaState.taxableYearsCovered.join(', ')}.

Upon review pursuant to the National Internal Revenue Code (NIRC) of 1997, as amended, and prevailing Bureau issuances (including RMO No. 1-2026 and RMC No. 14-2026), we respectfully place on record that the subject eLA suffers from the following fatal legal and procedural defects:

${defectBullets || 'No defects recorded.'}

In accordance with settled Supreme Court jurisprudence (including CIR v. McDonald’s Philippines Realty Corp., G.R. No. 242670) and the BIR’s Single-Instance Audit Framework, an audit conducted pursuant to a defective or unauthorized Letter of Authority is null and void ab initio.

Accordingly, we respectfully request the immediate cancellation/withdrawal of eLA No. ${loaState.elaSerialNumber} and written confirmation thereof, without prejudice to our rights under Republic Act No. 11032 (Ease of Doing Business Act) and the Taxpayer's Bill of Rights.

Very truly yours,

[TAXPAYER / AUTHORIZED REPRESENTATIVE NAME]
[TIN: XXX-XXX-XXX-000]
[REGISTERED BUSINESS NAME]

---
Prepared on this device with BantayNegosyo.ph, a free self-help tool. No details were sent to any server.`;
}

export function generateArtaComplaintText(filing, REFERENCE_TODAY = getTodayIso()) {
  const elapsed = calculateWorkingDaysElapsed(filing.dateSubmitted, REFERENCE_TODAY);
  const overdueDays = Math.max(0, elapsed - filing.statutoryDays);
  return `REPUBLIC OF THE PHILIPPINES
ANTI-RED TAPE AUTHORITY (ARTA) / OFFICE OF THE PRESIDENT (8888)
SWORN STATEMENT / FORMAL REPORT OF STATUTORY SLA VIOLATION (RA 11032)

Date of Report: ${REFERENCE_TODAY}
Complainant: [TAXPAYER / BUSINESS OWNER NAME]
Contact Details: [MOBILE / EMAIL]

RESPONDENT GOVERNMENT OFFICE:
Agency: ${filing.agency}
Specific Office / RDO / Station: ${filing.officeName}
Receiving Officer / Desk: ${filing.officerName || 'Receiving Personnel on Duty'}

TRANSACTION DETAILS:
Service Applied For: ${filing.transactionTitle}
Transaction Classification: ${filing.complexity} (Statutory Limit: ${filing.statutoryDays} Working Days under RA 11032 Sec. 9)
Date of Complete Submission: ${filing.dateSubmitted}
Official Receiving Reference No.: ${filing.receivingRef}
Elapsed Working Days (Excl. Weekends & PH Holidays): ${elapsed} Working Days
Days Past Statutory Deadline: ${overdueDays} Working Day(s)

STATEMENT OF FACTS AND VIOLATION:
1. On ${filing.dateSubmitted}, Complainant submitted complete documentary requirements for "${filing.transactionTitle}" at ${filing.officeName}, acknowledged under Receiving Reference No. ${filing.receivingRef}.
2. Under Section 9 of Republic Act No. 11032 (Ease of Doing Business and Efficient Government Service Delivery Act of 2018), ${filing.complexity} transactions must be acted upon within ${filing.statutoryDays} working days.
3. As of ${REFERENCE_TODAY}, ${elapsed} working days have elapsed without release of the requested permit/clearance nor issuance of any formal, written Notice of Deficiency.
4. Pursuant to Section 10 of RA 11032, failure of the concerned office to render action within the prescribed processing time constitutes a violation of the Act and warrants automatic approval/extension as well as administrative accountability under Section 21.

PRAYER:
Wherefore, Complainant respectfully requests the Anti-Red Tape Authority (ARTA) to:
(a) Issue an immediate Order directing ${filing.officeName} to release the pending clearance/permit; and
(b) Investigate the responsible officials for violation of RA 11032.

[SIGNATURE OVER PRINTED NAME]
Attachments: [1] Scanned Receiving Copy (${filing.receivingRef}), [2] Government-Issued ID`;
}

// The date that is `days` working days after startDateIso (weekends and
// PH non-working days skipped). Counting matches calculateWorkingDaysElapsed.
export function addWorkingDays(startDateIso, days) {
  const cursor = new Date(startDateIso + 'T00:00:00');
  let added = 0;
  while (added < days) {
    cursor.setDate(cursor.getDate() + 1);
    const dow = cursor.getDay();
    if (dow !== 0 && dow !== 6 && !PH_NON_WORKING_DAYS.has(toLocalIsoDate(cursor))) added++;
  }
  return toLocalIsoDate(cursor);
}
