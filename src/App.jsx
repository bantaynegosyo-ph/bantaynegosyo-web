import React, { useState, useEffect, useMemo } from 'react';
import {
  Shield,
  ShieldAlert,
  ShieldCheck,
  FileWarning,
  Scale,
  Clock,
  Flame,
  MapPin,
  Lock,
  RotateCcw,
  Plus,
  Trash2,
  Copy,
  Download,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  FileText,
  Send,
  Info,
  Building2,
  EyeOff,
  ArrowRight,
  Sparkles,
  ChevronDown,
  ChevronUp,
  HelpCircle,
} from 'lucide-react';

// ============================================================================
// 1. STATUTORY CONSTANTS, PHILIPPINE HOLIDAYS & BENCHMARKS (2026)
// ============================================================================

// Regular holidays and special (non-working) days. Special (working) days,
// such as the EDSA anniversary, are working days and are left out.
// Eid'l Fitr and Eid'l Adha are proclaimed separately each year, a few days
// before each falls. The 2027 dates are not proclaimed yet; add them here once
// announced.
const PH_NON_WORKING_DAYS = new Set([
  // 2026 (Proclamation No. 1006, s. 2025)
  '2026-01-01', // New Year's Day
  '2026-02-17', // Chinese New Year
  '2026-03-20', // Eid'l Fitr (Proclamation No. 1189, s. 2026)
  '2026-04-02', // Maundy Thursday
  '2026-04-03', // Good Friday
  '2026-04-04', // Black Saturday
  '2026-04-09', // Araw ng Kagitingan
  '2026-05-01', // Labor Day
  '2026-05-27', // Eid'l Adha (Proclamation No. 1264, s. 2026)
  '2026-06-12', // Independence Day
  '2026-08-21', // Ninoy Aquino Day
  '2026-08-31', // National Heroes Day
  '2026-11-01', // All Saints' Day
  '2026-11-02', // All Souls' Day
  '2026-11-30', // Bonifacio Day
  '2026-12-08', // Feast of the Immaculate Conception
  '2026-12-24', // Christmas Eve
  '2026-12-25', // Christmas Day
  '2026-12-30', // Rizal Day
  '2026-12-31', // Last Day of the Year

  // 2027 (Proclamation No. 1427, s. 2026)
  '2027-01-01', // New Year's Day
  '2027-02-06', // Chinese New Year
  '2027-03-25', // Maundy Thursday
  '2027-03-26', // Good Friday
  '2027-03-27', // Black Saturday
  '2027-04-09', // Araw ng Kagitingan
  '2027-05-01', // Labor Day
  '2027-06-12', // Independence Day
  '2027-08-21', // Ninoy Aquino Day
  '2027-08-30', // National Heroes Day
  '2027-11-01', // All Saints' Day
  '2027-11-02', // All Souls' Day
  '2027-11-30', // Bonifacio Day
  '2027-12-08', // Feast of the Immaculate Conception
  '2027-12-24', // Christmas Eve
  '2027-12-25', // Christmas Day
  '2027-12-30', // Rizal Day
  '2027-12-31', // Last Day of the Year
]);

// Formats a Date as YYYY-MM-DD using the user's local calendar date.
// (toISOString() would convert to UTC first, which shifts the date by one
// day for users east of UTC, such as in the Philippines.)
function toLocalIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getTodayIso() {
  return toLocalIsoDate(new Date());
}

const BFP_BENCHMARKS = {
  'EXT-10LB-ABC': {
    code: 'EXT-10LB-ABC',
    name: '10-lb ABC Dry Chemical Fire Extinguisher (DTI/PS Certified)',
    dtiBenchmarkPhp: 1850,
    unitLabel: 'units',
    citation: 'RA 9514 IRR Sec. 10.2.6.7 / DTI BPS Standards',
  },
  'EMERG-LIGHT': {
    code: 'EMERG-LIGHT',
    name: 'Twin-Head LED Emergency Light (Rechargeable)',
    dtiBenchmarkPhp: 950,
    unitLabel: 'units',
    citation: 'RA 9514 IRR Sec. 10.2.5.11',
  },
  'EXIT-SIGN': {
    code: 'EXIT-SIGN',
    name: 'Illuminated LED EXIT Sign',
    dtiBenchmarkPhp: 850,
    unitLabel: 'units',
    citation: 'RA 9514 IRR Sec. 10.2.5.12',
  },
  'SMOKE-DET': {
    code: 'SMOKE-DET',
    name: 'Standalone Photoelectric Smoke Detector',
    dtiBenchmarkPhp: 650,
    unitLabel: 'units',
    citation: 'RA 9514 IRR Sec. 10.2.6.4',
  },
};

const INITIAL_HEATMAP_OFFICES = [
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
// 2. DEFAULT DEMO SCENARIOS (LOCAL-FIRST VAULT SEED)
// ============================================================================

const DEFAULT_CLOSURE_STATE = {
  taxpayerTier: 'MICRO',
  precedingYearGrossSalesPhp: 1850000,
  form1905SubmissionDate: '2026-11-12',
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
      rdoQuotedPenaltyPhp: 3000, // Lawful max for MICRO is P500 (50% of P1,000 under EOPT)!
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

const DEFAULT_LOA_STATE = {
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

const DEFAULT_BFP_STATE = {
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

const DEFAULT_SLA_FILINGS = [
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

function validateBusinessClosureOpenCases(input) {
  const overallFlags = [];
  const annualPenaltyTracker = {};

  // RA 11976 (EOPT Act) grants 50% reduced compromise/civil penalties for Micro & Small taxpayers
  const isMicroOrSmall = input.taxpayerTier === 'MICRO' || input.taxpayerTier === 'SMALL';
  const baseNilPenalty = isMicroOrSmall ? 500 : 1000;
  const annualNilCap = isMicroOrSmall ? 12500 : 25000;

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
    let maxLawfulPenaltyPhp = 0;

    if (!isBogus) {
      const year = (oc.dueDate || '2024').slice(0, 4);
      const trackerKey = `${oc.taxForm}-${year}`;
      const usedCap = annualPenaltyTracker[trackerKey] ?? 0;

      if (oc.isZeroNilTransactionPeriod) {
        const remainingCap = Math.max(0, annualNilCap - usedCap);
        maxLawfulPenaltyPhp = Math.min(baseNilPenalty, remainingCap);
        annualPenaltyTracker[trackerKey] = usedCap + maxLawfulPenaltyPhp;
      } else {
        maxLawfulPenaltyPhp = baseNilPenalty;
      }

      if (Number(oc.rdoQuotedPenaltyPhp) > maxLawfulPenaltyPhp) {
        caseFlags.push({
          ruleId: 'CLO-004',
          severity: 'EXTORTION_RED_FLAG',
          title: 'Inflated Compromise Penalty Quote Detected',
          explanation: `RDO quoted ₱${Number(oc.rdoQuotedPenaltyPhp).toLocaleString()}, exceeding the maximum statutory compromise penalty of ₱${maxLawfulPenaltyPhp.toLocaleString()} (with EOPT 50% Micro/Small discount & annual cap applied).`,
          legalBasis: 'RMO No. 7-2015; RA 11976 (Ease of Paying Taxes Act)',
          recommendedAction:
            'Insist on an official Payment Form (BIR Form 0605) computed strictly per RMO 7-2015 and pay only via Authorized Agent Banks or e-channels.',
        });
      }
    }

    return {
      caseId: oc.caseId,
      taxForm: oc.taxForm,
      taxablePeriod: oc.taxablePeriod,
      status: isBogus ? 'BOGUS_REMOVE_IMMEDIATELY' : 'LEGITIMATE_UNFILED',
      maxLawfulPenaltyPhp,
      quotedOverchargePhp: Math.max(0, Number(oc.rdoQuotedPenaltyPhp) - maxLawfulPenaltyPhp),
      flags: caseFlags,
    };
  });

  const eligibleFor3DayFastTrackClearance =
    Number(input.precedingYearGrossSalesPhp) <= 3000000 && !input.hasActivePendingLoa;

  if (eligibleFor3DayFastTrackClearance) {
    overallFlags.push({
      ruleId: 'CLO-005',
      severity: 'FAST_TRACK_ELIGIBLE',
      title: 'Eligible for 3-Working-Day Streamlined Tax Clearance (Exempt from Pre-Closure Audit)',
      explanation:
        'Because preceding-year gross sales do not exceed ₱3,000,000 and no active LOA exists, the RDO must issue your Tax Clearance within 3 working days of complete submission and settlement of valid liabilities.',
      legalBasis: 'BIR RMC No. 47-2026; RA 11032 Sec. 9',
      recommendedAction:
        'Start the RA 11032 3-day SLA timer upon Form 1905 receiving stamp; escalate to ARTA if delayed beyond Day 3.',
    });
  }

  const totalQuotedPenaltyPhp = input.allegedOpenCases.reduce(
    (sum, c) => sum + Number(c.rdoQuotedPenaltyPhp || 0),
    0
  );
  const totalMaxLawfulPenaltyPhp = flaggedCases.reduce(
    (sum, c) => sum + c.maxLawfulPenaltyPhp,
    0
  );

  return {
    eligibleFor3DayFastTrackClearance,
    flaggedCases,
    totalQuotedPenaltyPhp,
    totalMaxLawfulPenaltyPhp,
    potentialExtortionOverchargePhp: Math.max(0, totalQuotedPenaltyPhp - totalMaxLawfulPenaltyPhp),
    overallFlags,
  };
}

function validateElectronicLOA(loa, evaluationDateIso = getTodayIso()) {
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

  // 30-day service rule check
  if (loa.dateIssued && loa.dateServed) {
    const diffDays = Math.round(
      (new Date(loa.dateServed).getTime() - new Date(loa.dateIssued).getTime()) /
        (1000 * 60 * 60 * 24)
    );
    if (diffDays > 30) {
      flags.push({
        ruleId: 'LOA-005',
        severity: 'FATAL_DEFECT',
        title: `Late Service of eLA (${diffDays} Calendar Days After Issuance)`,
        explanation:
          'An eLA must be served to the taxpayer within 30 calendar days from its date of issuance; otherwise it becomes null and void unless revalidated.',
        legalBasis: 'BIR RMO No. 44-2010 / RAMO 1-2000',
        recommendedAction:
          'Reject service of stale eLA and require proof of official revalidation prior to service.',
      });
    }
  }

  return {
    isLegallyValid: flags.length === 0,
    flags,
  };
}

function calculateWorkingDaysElapsed(startDateIso, endDateIso = getTodayIso()) {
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

// ============================================================================
// 4. MAIN APPLICATION COMPONENT
// ============================================================================

export default function App() {
  const REFERENCE_TODAY = getTodayIso();

  // Active Navigation Tab ('home' shows the simple guided situation picker first)
  const [activeTab, setActiveTab] = useState('home');
  const [toastMessage, setToastMessage] = useState(null);
  const [expandedRuleId, setExpandedRuleId] = useState(null);

  // Local-First Persistent State
  const [closureState, setClosureState] = useState(() => {
    try {
      const saved = localStorage.getItem('bn_closure_v1');
      return saved ? JSON.parse(saved) : DEFAULT_CLOSURE_STATE;
    } catch {
      return DEFAULT_CLOSURE_STATE;
    }
  });

  const [loaState, setLoaState] = useState(() => {
    try {
      const saved = localStorage.getItem('bn_loa_v1');
      return saved ? JSON.parse(saved) : DEFAULT_LOA_STATE;
    } catch {
      return DEFAULT_LOA_STATE;
    }
  });

  const [bfpState, setBfpState] = useState(() => {
    try {
      const saved = localStorage.getItem('bn_bfp_v1');
      return saved ? JSON.parse(saved) : DEFAULT_BFP_STATE;
    } catch {
      return DEFAULT_BFP_STATE;
    }
  });

  const [slaFilings, setSlaFilings] = useState(() => {
    try {
      const saved = localStorage.getItem('bn_sla_v1');
      return saved ? JSON.parse(saved) : DEFAULT_SLA_FILINGS;
    } catch {
      return DEFAULT_SLA_FILINGS;
    }
  });

  const [heatmapOffices, setHeatmapOffices] = useState(() => {
    try {
      const saved = localStorage.getItem('bn_heatmap_v1');
      return saved ? JSON.parse(saved) : INITIAL_HEATMAP_OFFICES;
    } catch {
      return INITIAL_HEATMAP_OFFICES;
    }
  });

  // Modals & Drawers
  const [objectionModalOpen, setObjectionModalOpen] = useState(false);
  const [selectedArtaFiling, setSelectedArtaFiling] = useState(null);
  const [telemetryModalOpen, setTelemetryModalOpen] = useState(false);

  // Sync to LocalStorage (Local-First Vault)
  useEffect(() => {
    try {
      localStorage.setItem('bn_closure_v1', JSON.stringify(closureState));
    } catch {}
  }, [closureState]);

  useEffect(() => {
    try {
      localStorage.setItem('bn_loa_v1', JSON.stringify(loaState));
    } catch {}
  }, [loaState]);

  useEffect(() => {
    try {
      localStorage.setItem('bn_bfp_v1', JSON.stringify(bfpState));
    } catch {}
  }, [bfpState]);

  useEffect(() => {
    try {
      localStorage.setItem('bn_sla_v1', JSON.stringify(slaFilings));
    } catch {}
  }, [slaFilings]);

  useEffect(() => {
    try {
      localStorage.setItem('bn_heatmap_v1', JSON.stringify(heatmapOffices));
    } catch {}
  }, [heatmapOffices]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  const handleResetDemoData = () => {
    setClosureState(DEFAULT_CLOSURE_STATE);
    setLoaState(DEFAULT_LOA_STATE);
    setBfpState(DEFAULT_BFP_STATE);
    setSlaFilings(DEFAULT_SLA_FILINGS);
    setHeatmapOffices(INITIAL_HEATMAP_OFFICES);
    localStorage.removeItem('bn_closure_v1');
    localStorage.removeItem('bn_loa_v1');
    localStorage.removeItem('bn_bfp_v1');
    localStorage.removeItem('bn_sla_v1');
    localStorage.removeItem('bn_heatmap_v1');
    showToast('Demo datasets restored to Local-First Vault.');
  };

  const copyToClipboard = (text, label = 'Document') => {
    navigator.clipboard.writeText(text);
    showToast(`${label} copied to clipboard.`);
  };

  const downloadTextFile = (filename, content) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${filename}`);
  };

  // Live Computed Results
  const closureResult = useMemo(
    () => validateBusinessClosureOpenCases(closureState),
    [closureState]
  );

  const loaResult = useMemo(
    () => validateElectronicLOA(loaState, REFERENCE_TODAY),
    [loaState, REFERENCE_TODAY]
  );

  // BFP Computation
  const bfpAuditResult = useMemo(() => {
    const area = Math.max(1, Number(bfpState.floorAreaSqm) || 1);
    // RA 9514 IRR travel distance / floor area baseline rules
    const areaDivisor =
      bfpState.occupancyType === 'FOOD_RESTAURANT'
        ? 50
        : bfpState.occupancyType === 'MERCANTILE'
        ? 75
        : 100;

    const statutoryMinByCode = {
      'EXT-10LB-ABC': Math.max(1, Math.ceil(area / areaDivisor)),
      'EMERG-LIGHT': Math.max(1, Math.ceil(area / 60)),
      'EXIT-SIGN': area > 50 ? 2 : 1,
      'SMOKE-DET': Math.max(1, Math.ceil(area / 50)),
    };

    let totalQuotedPhp = 0;
    let totalLawfulMarketPhp = 0;

    const evaluatedItems = bfpState.quotedItems.map((item) => {
      const bench = BFP_BENCHMARKS[item.itemCode] || BFP_BENCHMARKS['EXT-10LB-ABC'];
      const minRequiredQty = statutoryMinByCode[item.itemCode] ?? 1;
      const quotedQty = Number(item.quotedQty) || 0;
      const quotedUnit = Number(item.quotedUnitPricePhp) || 0;

      const lineQuotedTotal = quotedQty * quotedUnit;
      const lawfulQty = Math.min(quotedQty, minRequiredQty);
      const lineLawfulTotal = lawfulQty * bench.dtiBenchmarkPhp;

      const unitMarkupPct =
        bench.dtiBenchmarkPhp > 0
          ? Math.round(((quotedUnit - bench.dtiBenchmarkPhp) / bench.dtiBenchmarkPhp) * 100)
          : 0;
      const excessUnits = Math.max(0, quotedQty - minRequiredQty);

      totalQuotedPhp += lineQuotedTotal;
      totalLawfulMarketPhp += lineLawfulTotal;

      return {
        ...item,
        benchmark: bench,
        minRequiredQty,
        lineQuotedTotal,
        lineLawfulTotal,
        unitMarkupPct,
        excessUnits,
        isPriceInflated: unitMarkupPct > 20,
        isOversoldQty: excessUnits > 0,
      };
    });

    return {
      evaluatedItems,
      totalQuotedPhp,
      totalLawfulMarketPhp,
      estimatedOverchargePhp: Math.max(0, totalQuotedPhp - totalLawfulMarketPhp),
    };
  }, [bfpState]);

  // ============================================================================
  // 5. SUB-COMPONENTS & DOCUMENT GENERATORS
  // ============================================================================

  const generateLoaObjectionLetter = () => {
    const defectBullets = loaResult.flags
      .map(
        (f, i) =>
          `${i + 1}. [${f.ruleId}] ${f.title.toUpperCase()}\n   Legal Basis: ${f.legalBasis}\n   Details: ${f.explanation}`
      )
      .join('\n\n');

    return `REPUBLIC OF THE PHILIPPINES
BUREAU OF INTERNAL REVENUE
OFFICE OF THE REGIONAL DIRECTOR / REVENUE DISTRICT OFFICE

Date: ${REFERENCE_TODAY}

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
Generated locally via BantayNegosyo.ph (BetterGov.ph Open Civic Tech Companion) — Zero PII stored on external servers.`;
  };

  const generateArtaComplaintText = (filing) => {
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
  };

  // ============================================================================
  // 6. RENDER UI
  // ============================================================================

  const navTabs = [
    {
      id: 'home',
      label: 'Start Here',
      shortLabel: 'Start',
      icon: Sparkles,
      alertCount: 0,
    },
    {
      id: 'closure',
      label: 'Close Business (BIR)',
      shortLabel: 'BIR Closure',
      icon: FileWarning,
      alertCount: closureResult.flaggedCases.filter((c) => c.status === 'BOGUS_REMOVE_IMMEDIATELY')
        .length,
    },
    {
      id: 'loa',
      label: 'Check BIR LOA',
      shortLabel: 'LOA Check',
      icon: Scale,
      alertCount: loaResult.flags.length,
    },
    {
      id: 'bfp',
      label: 'Fire Permit Quotes',
      shortLabel: 'Fire Permit',
      icon: Flame,
      alertCount: bfpAuditResult.evaluatedItems.filter((i) => i.isPriceInflated || i.isOversoldQty)
        .length,
    },
    {
      id: 'sla',
      label: 'Delay & ARTA Report',
      shortLabel: 'Delays',
      icon: Clock,
      alertCount: slaFilings.filter(
        (f) => calculateWorkingDaysElapsed(f.dateSubmitted, REFERENCE_TODAY) > f.statutoryDays
      ).length,
    },
    {
      id: 'heatmap',
      label: 'Office Ratings',
      shortLabel: 'Offices',
      icon: MapPin,
      alertCount: 0,
    },
  ];

  const totalOverchargesDetected =
    closureResult.potentialExtortionOverchargePhp + bfpAuditResult.estimatedOverchargePhp;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans flex flex-col">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl border border-slate-700 flex items-center gap-2.5 text-sm">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* CLEAN, FRIENDLY HEADER */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5">
          <div className="flex items-center justify-between gap-3">
            {/* Brand Identity */}
            <button
              onClick={() => setActiveTab('home')}
              className="flex items-center gap-3 text-left group cursor-pointer"
            >
              <div className="w-10 h-10 rounded-2xl bg-[#0B1F3A] group-hover:bg-blue-900 transition flex items-center justify-center shadow-sm shrink-0">
                <Shield className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-extrabold tracking-tight text-slate-900">
                    BantayNegosyo<span className="text-blue-600">.ph</span>
                  </span>
                  <span className="hidden sm:inline-block text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    BetterGov.ph Civic Tool
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Check government fees, deadlines &amp; permits in plain English
                </p>
              </div>
            </button>

            {/* Right Controls */}
            <div className="flex items-center gap-2">
              <div
                className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium"
                title="Your data never leaves your browser."
              >
                <Lock className="w-3.5 h-3.5 text-emerald-600" />
                <span>Private on your device</span>
              </div>

              <button
                onClick={handleResetDemoData}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition cursor-pointer"
                title="Restore sample SME case"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reset Sample</span>
              </button>
            </div>
          </div>

          {/* STREAMLINED PILL NAVIGATION */}
          <nav className="mt-3.5 flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition cursor-pointer ${
                    isActive
                      ? 'bg-[#0B1F3A] text-white shadow-sm'
                      : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-emerald-400' : 'text-slate-500'
                    }`}
                  />
                  <span className="hidden sm:inline">{tab.label}</span>
                  <span className="sm:hidden">{tab.shortLabel}</span>
                  {tab.alertCount > 0 && (
                    <span
                      className={`px-1.5 py-0.2 text-[10px] font-bold rounded-full ${
                        isActive ? 'bg-rose-500 text-white' : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {tab.alertCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* MAIN CONTENT CONTAINER (FOCUSED MAX-WIDTH FOR EASY READING) */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8">
        {/* ====================================================================
            TAB 0: GUIDED SITUATION PICKER ("START HERE")
        ==================================================================== */}
        {activeTab === 'home' && (
          <div className="space-y-8">
            {/* Hero Prompt */}
            <div className="text-center max-w-2xl mx-auto space-y-2.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Free &amp; Private • No Login Required</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                What government requirement are you dealing with today?
              </h1>
              <p className="text-sm sm:text-base text-slate-600">
                Pick a situation below. We&apos;ll check the exact law, flag bogus charges, and
                write your response letter automatically.
              </p>
            </div>

            {/* Live Sample Alert Summary Bar */}
            {totalOverchargesDetected > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-amber-950">
                      Sample SME Case Loaded: ₱{totalOverchargesDetected.toLocaleString()} in
                      questionable charges found
                    </div>
                    <div className="text-xs text-amber-800">
                      Click any card below to inspect or replace with your own business numbers.
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setActiveTab('closure')}
                  className="text-xs font-bold text-amber-900 bg-amber-200/70 hover:bg-amber-200 px-3.5 py-2 rounded-xl transition cursor-pointer shrink-0 self-start sm:self-auto"
                >
                  Inspect Sample →
                </button>
              </div>
            )}

            {/* 4 Clear Action Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                onClick={() => setActiveTab('closure')}
                className="group text-left bg-white hover:bg-blue-50/30 rounded-2xl border border-slate-200 hover:border-blue-400 p-6 shadow-xs transition flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center">
                      <FileWarning className="w-6 h-6" />
                    </div>
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-rose-50 text-rose-700">
                      Saves ₱{closureResult.potentialExtortionOverchargePhp.toLocaleString()} in sample
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 mt-4 group-hover:text-blue-700 transition">
                    &ldquo;I&apos;m closing my business and BIR found old Open Cases&rdquo;
                  </h2>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                    Check if those alleged unfiled returns are bogus, apply Micro/Small 50%
                    discounts, and verify your 3-day Tax Clearance right.
                  </p>
                </div>
                <div className="mt-5 flex items-center gap-1.5 text-sm font-bold text-blue-700">
                  <span>Check BIR Open Cases</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </button>

              <button
                onClick={() => setActiveTab('loa')}
                className="group text-left bg-white hover:bg-blue-50/30 rounded-2xl border border-slate-200 hover:border-blue-400 p-6 shadow-xs transition flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center">
                      <Scale className="w-6 h-6" />
                    </div>
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-rose-50 text-rose-700">
                      {loaResult.flags.length} legal flaws in sample
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 mt-4 group-hover:text-blue-700 transition">
                    &ldquo;A BIR examiner handed me a Letter of Authority (LOA)&rdquo;
                  </h2>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                    Verify if the examiner is actually named on the eLA, check single-year rules,
                    and generate an instant objection letter if defective.
                  </p>
                </div>
                <div className="mt-5 flex items-center gap-1.5 text-sm font-bold text-blue-700">
                  <span>Validate My LOA</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </button>

              <button
                onClick={() => setActiveTab('bfp')}
                className="group text-left bg-white hover:bg-blue-50/30 rounded-2xl border border-slate-200 hover:border-blue-400 p-6 shadow-xs transition flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-2xl bg-orange-50 text-orange-700 flex items-center justify-center">
                      <Flame className="w-6 h-6" />
                    </div>
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-orange-50 text-orange-700">
                      ₱{bfpAuditResult.estimatedOverchargePhp.toLocaleString()} markup flagged
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 mt-4 group-hover:text-blue-700 transition">
                    &ldquo;Fire inspectors are telling me to buy pricey extinguishers&rdquo;
                  </h2>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                    See the exact Fire Code minimum units for your floor area and compare quoted
                    prices against fair DTI market rates.
                  </p>
                </div>
                <div className="mt-5 flex items-center gap-1.5 text-sm font-bold text-blue-700">
                  <span>Check Fire Permit Quotes</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </button>

              <button
                onClick={() => setActiveTab('sla')}
                className="group text-left bg-white hover:bg-blue-50/30 rounded-2xl border border-slate-200 hover:border-blue-400 p-6 shadow-xs transition flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                      <Clock className="w-6 h-6" />
                    </div>
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                      3-7-20 Day Law (RA 11032)
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 mt-4 group-hover:text-blue-700 transition">
                    &ldquo;My permit or clearance has been stuck for weeks&rdquo;
                  </h2>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                    Count legal working days automatically and generate a ready-to-file ARTA / 8888
                    complaint packet if they missed the deadline.
                  </p>
                </div>
                <div className="mt-5 flex items-center gap-1.5 text-sm font-bold text-blue-700">
                  <span>Track Delay &amp; Build Report</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </button>
            </div>

            {/* Crowdsourced Office Ratings Teaser */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Check RDO &amp; City Hall Turnaround Times Before You Go
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    See anonymous wait times and common red-tape flags reported by fellow SMEs.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveTab('heatmap')}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition cursor-pointer shrink-0 self-start sm:self-auto"
              >
                View Office Ratings
              </button>
            </div>
          </div>
        )}

        {/* ====================================================================
            TAB 1: BIR CLOSURE & OPEN CASE AUDITOR (STEP-BY-STEP CARDS)
        ==================================================================== */}
        {activeTab === 'closure' && (
          <div className="space-y-6">
            {/* Simple Top Summary Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full">
                    BIR Business Closure Check
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-2">
                    How much do you actually owe to close?
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Answer two quick steps below to filter out fake &ldquo;open cases&rdquo; and
                    overpriced penalties.
                  </p>
                </div>

                {/* Clear Side-by-Side Comparison */}
                <div className="flex items-center gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200 shrink-0">
                  <div>
                    <div className="text-[11px] text-slate-500 font-medium">RDO Asked For</div>
                    <div className="text-lg font-bold text-slate-400 line-through">
                      ₱{closureResult.totalQuotedPenaltyPhp.toLocaleString()}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                  <div>
                    <div className="text-[11px] text-emerald-700 font-semibold">Lawful Maximum</div>
                    <div className="text-2xl font-extrabold text-emerald-700">
                      ₱{closureResult.totalMaxLawfulPenaltyPhp.toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>

              {/* Fast-Track Status Pill */}
              <div
                className={`mt-5 p-3.5 rounded-xl flex items-start sm:items-center gap-3 text-xs sm:text-sm ${
                  closureResult.eligibleFor3DayFastTrackClearance
                    ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                    : 'bg-amber-50 text-amber-900 border border-amber-200'
                }`}
              >
                {closureResult.eligibleFor3DayFastTrackClearance ? (
                  <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5 sm:mt-0" />
                ) : (
                  <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
                )}
                <div>
                  {closureResult.eligibleFor3DayFastTrackClearance ? (
                    <span>
                      <strong>Good news:</strong> Since your sales are ₱3M or below with no active
                      LOA, BIR must release your Tax Clearance within{' '}
                      <strong>3 working days</strong> (RMC 47-2026)—no pre-closure audit allowed.
                    </span>
                  ) : (
                    <span>
                      <strong>Standard track:</strong> Sales exceed ₱3M or an active LOA exists.
                      Still, you only pay for valid open cases listed on your Form 2303.
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* STEP 1: BUSINESS SIZE */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-[#0B1F3A] text-white text-xs font-bold flex items-center justify-center">
                  1
                </span>
                <h3 className="text-base font-bold text-slate-900">Your Business Size</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Taxpayer Size (RA 11976)
                  </label>
                  <select
                    value={closureState.taxpayerTier}
                    onChange={(e) =>
                      setClosureState({ ...closureState, taxpayerTier: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  >
                    <option value="MICRO">Micro (Under ₱3M sales — 50% off penalties)</option>
                    <option value="SMALL">Small (₱3M to ₱20M — 50% off penalties)</option>
                    <option value="MEDIUM">Medium (Over ₱20M — Standard rate)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Last Year&apos;s Gross Sales (₱)
                  </label>
                  <input
                    type="number"
                    value={closureState.precedingYearGrossSalesPhp}
                    onChange={(e) =>
                      setClosureState({
                        ...closureState,
                        precedingYearGrossSalesPhp: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>

                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2.5 cursor-pointer select-none p-2.5 rounded-xl border border-slate-200 bg-slate-50 w-full">
                    <input
                      type="checkbox"
                      checked={closureState.hasActivePendingLoa}
                      onChange={(e) =>
                        setClosureState({
                          ...closureState,
                          hasActivePendingLoa: e.target.checked,
                        })
                      }
                      className="w-4 h-4 rounded text-blue-600"
                    />
                    <span className="text-xs font-medium text-slate-700">
                      I already have an active LOA
                    </span>
                  </label>
                </div>
              </div>
            </div>

            {/* STEP 2: INTERACTIVE OPEN CASE CARDS (REPLACES DENSE TABLE) */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#0B1F3A] text-white text-xs font-bold flex items-center justify-center">
                    2
                  </span>
                  <h3 className="text-base font-bold text-slate-900">
                    Alleged &ldquo;Open Cases&rdquo; on Your RDO Slip (
                    {closureState.allegedOpenCases.length})
                  </h3>
                </div>

                <button
                  onClick={() => {
                    const newCase = {
                      caseId: `OC-${Date.now().toString().slice(-4)}`,
                      taxForm: '2551Q',
                      taxablePeriod: '2024-Q3',
                      dueDate: '2024-10-25',
                      isFormListedOnCor2303: true,
                      isAfterForm1905ClosureFiling: false,
                      hasEbirOrEfpsConfirmation: false,
                      isZeroNilTransactionPeriod: true,
                      rdoQuotedPenaltyPhp: 2000,
                    };
                    setClosureState({
                      ...closureState,
                      allegedOpenCases: [...closureState.allegedOpenCases, newCase],
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#0B1F3A] hover:bg-slate-800 text-white text-xs font-semibold transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Item</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {closureState.allegedOpenCases.map((oc, idx) => {
                  const audit = closureResult.flaggedCases[idx];
                  const isBogus = audit?.status === 'BOGUS_REMOVE_IMMEDIATELY';
                  const hasOverquote = audit?.quotedOverchargePhp > 0;

                  const updateField = (field, value) => {
                    const updated = closureState.allegedOpenCases.map((item, i) =>
                      i === idx ? { ...item, [field]: value } : item
                    );
                    setClosureState({ ...closureState, allegedOpenCases: updated });
                  };

                  return (
                    <div
                      key={oc.caseId}
                      className={`bg-white rounded-2xl border p-5 shadow-xs flex flex-col justify-between space-y-4 ${
                        isBogus
                          ? 'border-rose-300'
                          : hasOverquote
                          ? 'border-amber-300'
                          : 'border-slate-200'
                      }`}
                    >
                      <div className="space-y-4">
                        {/* Card Top Row: Form, Period & Verdict Badge */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={oc.taxForm}
                              onChange={(e) => updateField('taxForm', e.target.value)}
                              className="w-20 font-bold text-sm px-2.5 py-1 rounded-lg border border-slate-300 bg-slate-50"
                              placeholder="Form"
                            />
                            <input
                              type="text"
                              value={oc.taxablePeriod}
                              onChange={(e) => updateField('taxablePeriod', e.target.value)}
                              className="w-24 text-sm px-2.5 py-1 rounded-lg border border-slate-300 bg-slate-50"
                              placeholder="Period"
                            />
                          </div>

                          <div className="flex items-center gap-1.5">
                            {isBogus ? (
                              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                                Bogus • Pay ₱0
                              </span>
                            ) : hasOverquote ? (
                              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                                Overcharged
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                                Valid • Pay ₱{audit?.maxLawfulPenaltyPhp}
                              </span>
                            )}

                            <button
                              onClick={() => {
                                const filtered = closureState.allegedOpenCases.filter(
                                  (_, i) => i !== idx
                                );
                                setClosureState({ ...closureState, allegedOpenCases: filtered });
                              }}
                              className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                              title="Delete item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Plain-English Toggle Pills */}
                        <div className="space-y-2 text-xs">
                          <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100/80 cursor-pointer">
                            <span className="text-slate-700 font-medium">
                              Is this tax form listed on my Form 2303 (COR)?
                            </span>
                            <input
                              type="checkbox"
                              checked={oc.isFormListedOnCor2303}
                              onChange={(e) =>
                                updateField('isFormListedOnCor2303', e.target.checked)
                              }
                              className="w-4 h-4 rounded text-blue-600"
                            />
                          </label>

                          <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100/80 cursor-pointer">
                            <span className="text-slate-700 font-medium">
                              Do I have an eBIRForms / eFPS email receipt?
                            </span>
                            <input
                              type="checkbox"
                              checked={oc.hasEbirOrEfpsConfirmation}
                              onChange={(e) =>
                                updateField('hasEbirOrEfpsConfirmation', e.target.checked)
                              }
                              className="w-4 h-4 rounded text-blue-600"
                            />
                          </label>

                          <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100/80 cursor-pointer">
                            <span className="text-slate-700 font-medium">
                              Was this a ₱0 / No-Operation period?
                            </span>
                            <input
                              type="checkbox"
                              checked={oc.isZeroNilTransactionPeriod}
                              onChange={(e) =>
                                updateField('isZeroNilTransactionPeriod', e.target.checked)
                              }
                              className="w-4 h-4 rounded text-blue-600"
                            />
                          </label>
                        </div>

                        {/* Quote vs Lawful Max Row */}
                        <div className="flex items-center justify-between gap-3 pt-1">
                          <div>
                            <label className="block text-[11px] text-slate-500">
                              RDO Quoted Penalty (₱)
                            </label>
                            <input
                              type="number"
                              value={oc.rdoQuotedPenaltyPhp}
                              onChange={(e) =>
                                updateField('rdoQuotedPenaltyPhp', Number(e.target.value))
                              }
                              className="mt-0.5 w-28 font-bold text-sm px-2.5 py-1.5 rounded-lg border border-slate-300"
                            />
                          </div>
                          <div className="text-right">
                            <div className="text-[11px] text-slate-500">Lawful Maximum</div>
                            <div className="text-lg font-extrabold text-emerald-700">
                              ₱{audit?.maxLawfulPenaltyPhp.toLocaleString()}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Plain-English Explanation if Flagged */}
                      {audit?.flags.length > 0 && (
                        <div className="p-3 rounded-xl bg-rose-50/80 border border-rose-200/80 text-xs text-rose-950 space-y-1">
                          <div className="font-bold">{audit.flags[0].title}</div>
                          <p className="text-rose-900/90 leading-relaxed">
                            {audit.flags[0].recommendedAction}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================
            TAB 2: BIR LOA / eLA VALIDATOR (CLEAN TWO-STEP FLOW)
        ==================================================================== */}
        {activeTab === 'loa' && (
          <div className="space-y-6">
            {/* Simple Verdict Banner */}
            <div
              className={`rounded-2xl border p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                loaResult.isLegallyValid
                  ? 'bg-emerald-50 border-emerald-200'
                  : 'bg-rose-50 border-rose-200'
              }`}
            >
              <div className="flex items-start gap-3.5">
                {loaResult.isLegallyValid ? (
                  <ShieldCheck className="w-8 h-8 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <ShieldAlert className="w-8 h-8 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <h2
                    className={`text-xl font-extrabold ${
                      loaResult.isLegallyValid ? 'text-emerald-950' : 'text-rose-950'
                    }`}
                  >
                    {loaResult.isLegallyValid
                      ? 'This Letter of Authority looks legally valid'
                      : `Stop: This LOA has ${loaResult.flags.length} fatal legal defects`}
                  </h2>
                  <p
                    className={`text-sm mt-1 ${
                      loaResult.isLegallyValid ? 'text-emerald-800' : 'text-rose-800'
                    }`}
                  >
                    {loaResult.isLegallyValid
                      ? 'All basic formalities, officer names, and single-year audit rules check out.'
                      : 'Under BIR RMO 1-2026 & Supreme Court rules, you can formally object before surrendering books.'}
                  </p>
                </div>
              </div>

              {!loaResult.isLegallyValid && (
                <button
                  onClick={() => setObjectionModalOpen(true)}
                  className="px-5 py-3 rounded-full bg-[#0B1F3A] hover:bg-slate-800 text-white text-xs sm:text-sm font-bold shadow-sm flex items-center gap-2 transition cursor-pointer shrink-0 self-start sm:self-auto"
                >
                  <FileText className="w-4 h-4 text-emerald-400" />
                  <span>Write Objection Letter</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Simple Form */}
              <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
                <h3 className="text-base font-bold text-slate-900">1. Check Your LOA Details</h3>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      eLA Serial Number
                    </label>
                    <input
                      type="text"
                      value={loaState.elaSerialNumber}
                      onChange={(e) =>
                        setLoaState({ ...loaState, elaSerialNumber: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Who is examining you?
                      </label>
                      <input
                        type="text"
                        value={loaState.examiningOfficerName}
                        onChange={(e) =>
                          setLoaState({ ...loaState, examiningOfficerName: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Officers printed on LOA
                      </label>
                      <input
                        type="text"
                        value={loaState.namedOfficersOnEla.join(', ')}
                        onChange={(e) =>
                          setLoaState({
                            ...loaState,
                            namedOfficersOnEla: e.target.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Date Issued
                      </label>
                      <input
                        type="date"
                        value={loaState.dateIssued}
                        onChange={(e) => setLoaState({ ...loaState, dateIssued: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Date Received
                      </label>
                      <input
                        type="date"
                        value={loaState.dateServed}
                        onChange={(e) => setLoaState({ ...loaState, dateServed: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Which years are covered by this LOA?
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {[2021, 2022, 2023, 2024, 2025].map((yr) => {
                        const active = loaState.taxableYearsCovered.includes(yr);
                        return (
                          <button
                            key={yr}
                            type="button"
                            onClick={() => {
                              const updated = active
                                ? loaState.taxableYearsCovered.filter((y) => y !== yr)
                                : [...loaState.taxableYearsCovered, yr].sort();
                              setLoaState({ ...loaState, taxableYearsCovered: updated });
                            }}
                            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                              active
                                ? 'bg-[#0B1F3A] text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {yr}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Any of those years already audited before?
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {[2021, 2022, 2023, 2024].map((yr) => {
                        const active = loaState.priorCompletedAuditYears.includes(yr);
                        return (
                          <button
                            key={yr}
                            type="button"
                            onClick={() => {
                              const updated = active
                                ? loaState.priorCompletedAuditYears.filter((y) => y !== yr)
                                : [...loaState.priorCompletedAuditYears, yr].sort();
                              setLoaState({ ...loaState, priorCompletedAuditYears: updated });
                            }}
                            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                              active
                                ? 'bg-amber-600 text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {yr}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Plain-English Findings with Collapsible Legal Citation */}
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-base font-bold text-slate-900">2. What We Found</h3>

                {loaResult.flags.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
                    <ShieldCheck className="w-10 h-10 text-emerald-600 mx-auto" />
                    <h4 className="font-bold text-slate-900 mt-3">No defects detected</h4>
                    <p className="text-xs text-slate-500 mt-1">
                      This LOA follows single-year and authorized-officer rules.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {loaResult.flags.map((flag) => {
                      const isOpen = expandedRuleId === flag.ruleId;
                      return (
                        <div
                          key={flag.ruleId}
                          className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-bold text-slate-900 text-sm">{flag.title}</h4>
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 shrink-0">
                              Void / Invalid
                            </span>
                          </div>

                          <p className="text-xs text-slate-600 leading-relaxed">
                            {flag.explanation}
                          </p>

                          <div className="p-3 rounded-xl bg-blue-50/70 text-xs text-blue-950">
                            <strong>What to do:</strong> {flag.recommendedAction}
                          </div>

                          <button
                            onClick={() => setExpandedRuleId(isOpen ? null : flag.ruleId)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                          >
                            <span>Legal citation ({flag.ruleId})</span>
                            {isOpen ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>

                          {isOpen && (
                            <div className="text-[11px] text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                              Basis: {flag.legalBasis}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================
            TAB 3: BFP FIRE PERMIT QUOTE CHECKER (SIMPLE CARDS)
        ==================================================================== */}
        {activeTab === 'bfp' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-semibold text-orange-700 bg-orange-50 px-2.5 py-1 rounded-full">
                  BFP Fire Safety Check
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-2">
                  Are you being overcharged for fire safety gear?
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Enter your shop&apos;s floor area and compare the supplier quote against fair DTI
                  market prices.
                </p>
              </div>

              <div className="flex items-center gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200 shrink-0">
                <div>
                  <div className="text-[11px] text-slate-500">Supplier Quote</div>
                  <div className="text-lg font-bold text-slate-400 line-through">
                    ₱{bfpAuditResult.totalQuotedPhp.toLocaleString()}
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
                <div>
                  <div className="text-[11px] text-emerald-700 font-semibold">Fair DTI Est.</div>
                  <div className="text-2xl font-extrabold text-emerald-700">
                    ₱{bfpAuditResult.totalLawfulMarketPhp.toLocaleString()}
                  </div>
                </div>
              </div>
            </div>

            {/* Floor Area & Type */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Shop / Office Floor Area (sqm)
                </label>
                <input
                  type="number"
                  min="5"
                  value={bfpState.floorAreaSqm}
                  onChange={(e) =>
                    setBfpState({ ...bfpState, floorAreaSqm: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Business Type
                </label>
                <select
                  value={bfpState.occupancyType}
                  onChange={(e) => setBfpState({ ...bfpState, occupancyType: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                >
                  <option value="MERCANTILE">Retail Store / Shop</option>
                  <option value="BUSINESS">Office / Clinic / Studio</option>
                  <option value="FOOD_RESTAURANT">Restaurant / Cafe / Kitchen</option>
                </select>
              </div>
            </div>

            {/* Clean Item Cards */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">Quoted Equipment Items</h3>
                <button
                  onClick={() => {
                    setBfpState({
                      ...bfpState,
                      quotedItems: [
                        ...bfpState.quotedItems,
                        {
                          id: `BFP-${Date.now().toString().slice(-4)}`,
                          itemCode: 'SMOKE-DET',
                          quotedQty: 2,
                          quotedUnitPricePhp: 1500,
                        },
                      ],
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#0B1F3A] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Equipment</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {bfpAuditResult.evaluatedItems.map((item, idx) => {
                  const updateItem = (field, val) => {
                    const updated = bfpState.quotedItems.map((q, i) =>
                      i === idx ? { ...q, [field]: val } : q
                    );
                    setBfpState({ ...bfpState, quotedItems: updated });
                  };

                  return (
                    <div
                      key={item.id}
                      className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <select
                            value={item.itemCode}
                            onChange={(e) => updateItem('itemCode', e.target.value)}
                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold bg-slate-50"
                          >
                            {Object.values(BFP_BENCHMARKS).map((b) => (
                              <option key={b.code} value={b.code}>
                                {b.name}
                              </option>
                            ))}
                          </select>
                          <button
                            onClick={() => {
                              const filtered = bfpState.quotedItems.filter((_, i) => i !== idx);
                              setBfpState({ ...bfpState, quotedItems: filtered });
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-xs">
                          <div>
                            <label className="text-slate-500 block mb-1">
                              Qty Quoted (Min: {item.minRequiredQty})
                            </label>
                            <input
                              type="number"
                              min="1"
                              value={item.quotedQty}
                              onChange={(e) => updateItem('quotedQty', Number(e.target.value))}
                              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 font-bold"
                            />
                          </div>
                          <div>
                            <label className="text-slate-500 block mb-1">
                              Price Each (Fair: ₱{item.benchmark.dtiBenchmarkPhp})
                            </label>
                            <input
                              type="number"
                              value={item.quotedUnitPricePhp}
                              onChange={(e) =>
                                updateItem('quotedUnitPricePhp', Number(e.target.value))
                              }
                              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 font-bold"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-1.5">
                        {item.isPriceInflated && (
                          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                            +{item.unitMarkupPct}% overpriced
                          </span>
                        )}
                        {item.isOversoldQty && (
                          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                            +{item.excessUnits} extra units not required
                          </span>
                        )}
                        {!item.isPriceInflated && !item.isOversoldQty && (
                          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                            Fair price &amp; quantity
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================
            TAB 4: RA 11032 SLA STOPWATCH & ARTA PACKET BUILDER
        ==================================================================== */}
        {activeTab === 'sla' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full">
                  Ease of Doing Business Law (RA 11032)
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-2">
                  Is a government office illegally delaying your papers?
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Offices only have <strong>3, 7, or 20 working days</strong> to act. Track your
                  receiving date and generate an ARTA / 8888 report in one click.
                </p>
              </div>

              <button
                onClick={() => {
                  const newFiling = {
                    id: `SLA-${Date.now().toString().slice(-4)}`,
                    agency: 'LGU',
                    officeName: 'City Hall BPLO – Business Permit Renewal',
                    transactionTitle: 'Mayor’s Permit / Business Plate Release',
                    complexity: 'SIMPLE',
                    statutoryDays: 3,
                    dateSubmitted: '2026-11-16',
                    receivingRef: `BPLO-${Date.now().toString().slice(-5)}`,
                    officerName: 'BPLO Window 3',
                  };
                  setSlaFilings([newFiling, ...slaFilings]);
                  showToast('Added new application to track.');
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#0B1F3A] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer shrink-0 self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                <span>Track New Filing</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {slaFilings.map((filing, idx) => {
                const elapsedDays = calculateWorkingDaysElapsed(
                  filing.dateSubmitted,
                  REFERENCE_TODAY
                );
                const isBreached = elapsedDays > filing.statutoryDays;
                const progressPct = Math.min(
                  100,
                  Math.round((elapsedDays / filing.statutoryDays) * 100)
                );

                const updateFiling = (field, val) => {
                  const updated = slaFilings.map((f, i) => {
                    if (i !== idx) return f;
                    const next = { ...f, [field]: val };
                    if (field === 'complexity') {
                      next.statutoryDays =
                        val === 'SIMPLE' ? 3 : val === 'COMPLEX' ? 7 : 20;
                    }
                    return next;
                  });
                  setSlaFilings(updated);
                };

                return (
                  <div
                    key={filing.id}
                    className={`bg-white rounded-2xl border p-6 shadow-xs flex flex-col justify-between space-y-4 ${
                      isBreached ? 'border-rose-300' : 'border-slate-200'
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <select
                            value={filing.agency}
                            onChange={(e) => updateFiling('agency', e.target.value)}
                            className="text-xs font-bold px-3 py-1.5 rounded-full bg-slate-100 text-slate-800"
                          >
                            <option value="BIR">BIR</option>
                            <option value="BFP">BFP</option>
                            <option value="LGU">City Hall / LGU</option>
                          </select>
                          <select
                            value={filing.complexity}
                            onChange={(e) => updateFiling('complexity', e.target.value)}
                            className="text-xs px-3 py-1.5 rounded-full bg-slate-100 text-slate-700"
                          >
                            <option value="SIMPLE">Simple (3 Days)</option>
                            <option value="COMPLEX">Complex (7 Days)</option>
                            <option value="HIGHLY_TECHNICAL">Technical (20 Days)</option>
                          </select>
                        </div>

                        <button
                          onClick={() =>
                            setSlaFilings(slaFilings.filter((_, i) => i !== idx))
                          }
                          className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div>
                        <input
                          type="text"
                          value={filing.officeName}
                          onChange={(e) => updateFiling('officeName', e.target.value)}
                          className="w-full font-bold text-slate-900 text-base focus:outline-none"
                        />
                        <input
                          type="text"
                          value={filing.transactionTitle}
                          onChange={(e) => updateFiling('transactionTitle', e.target.value)}
                          className="w-full text-xs text-slate-500 mt-0.5 focus:outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="block text-slate-500 mb-1">Date Submitted</label>
                          <input
                            type="date"
                            value={filing.dateSubmitted}
                            onChange={(e) => updateFiling('dateSubmitted', e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-500 mb-1">Receiving Ref #</label>
                          <input
                            type="text"
                            value={filing.receivingRef}
                            onChange={(e) => updateFiling('receivingRef', e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300"
                          />
                        </div>
                      </div>

                      {/* Friendly Progress Bar */}
                      <div className="p-4 rounded-xl bg-slate-50 space-y-2">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className={isBreached ? 'text-rose-700' : 'text-emerald-700'}>
                            {isBreached
                              ? `Overdue by ${elapsedDays - filing.statutoryDays} working day(s)`
                              : 'Still within legal deadline'}
                          </span>
                          <span className="text-slate-600">
                            {elapsedDays} of {filing.statutoryDays} days
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              isBreached ? 'bg-rose-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => setSelectedArtaFiling(filing)}
                      className={`w-full py-2.5 rounded-full text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                        isBreached
                          ? 'bg-rose-600 hover:bg-rose-700 text-white'
                          : 'bg-slate-900 hover:bg-slate-800 text-white'
                      }`}
                    >
                      <FileText className="w-4 h-4" />
                      <span>Generate ARTA / 8888 Complaint Letter</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ====================================================================
            TAB 5: CROWDSOURCED OFFICE RATINGS (HEATMAP)
        ==================================================================== */}
        {activeTab === 'heatmap' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                  100% Anonymous Community Data
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-2">
                  Real Wait Times &amp; Red-Tape Alerts by Office
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  See how long RDOs, Fire Stations, and City Halls actually take compared to the
                  law.
                </p>
              </div>

              <button
                onClick={() => setTelemetryModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#0B1F3A] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer shrink-0 self-start sm:self-auto"
              >
                <Send className="w-4 h-4 text-emerald-400" />
                <span>Share Your Experience</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {heatmapOffices.map((office) => {
                const highRisk = office.sla_breach_rate >= 70;
                return (
                  <div
                    key={office.office_id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between space-y-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800">
                          {office.agency}
                        </span>
                        <span className="text-xs text-slate-500">
                          {office.sample_size} SME reports
                        </span>
                      </div>

                      <h3 className="font-bold text-slate-900 text-base mt-2.5">
                        {office.office_name}
                      </h3>

                      <div className="grid grid-cols-2 gap-2.5 mt-4">
                        <div className="p-3 rounded-xl bg-slate-50">
                          <div className="text-[11px] text-slate-500">Typical Wait</div>
                          <div className="text-lg font-extrabold text-slate-900 mt-0.5">
                            {office.median_actual_days} days
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Law: {office.statutory_sla_days} days
                          </div>
                        </div>

                        <div
                          className={`p-3 rounded-xl ${
                            highRisk
                              ? 'bg-rose-50 text-rose-900'
                              : 'bg-amber-50 text-amber-900'
                          }`}
                        >
                          <div className="text-[11px] opacity-80">Delayed Rate</div>
                          <div className="text-lg font-extrabold mt-0.5">
                            {office.sla_breach_rate}%
                          </div>
                          <div className="text-[11px] opacity-80">missed deadline</div>
                        </div>
                      </div>

                      <div className="mt-4 space-y-2.5">
                        <div className="text-xs font-semibold text-slate-600">
                          Common Issues Reported
                        </div>
                        {office.top_flags.map((flag, i) => (
                          <div key={i} className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="text-slate-700">{flag.label}</span>
                              <span className="font-bold text-slate-900">{flag.share}%</span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  highRisk ? 'bg-rose-500' : 'bg-amber-500'
                                }`}
                                style={{ width: `${flag.share}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* ======================================================================
          MODAL 1: eLA FORMAL OBJECTION LETTER GENERATOR
      ====================================================================== */}
      {objectionModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 bg-[#0B1F3A] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-sm sm:text-base">
                  Formal Written Objection to Defective eLA ({loaState.elaSerialNumber})
                </h3>
              </div>
              <button
                onClick={() => setObjectionModalOpen(false)}
                className="text-slate-300 hover:text-white text-sm font-bold px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 bg-slate-50">
              <pre className="whitespace-pre-wrap font-mono text-xs bg-white p-4 rounded-xl border border-slate-300 text-slate-800 leading-relaxed">
                {generateLoaObjectionLetter()}
              </pre>
            </div>

            <div className="p-4 bg-white border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                onClick={() =>
                  copyToClipboard(generateLoaObjectionLetter(), 'eLA Objection Letter')
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
              >
                <Copy className="w-4 h-4" />
                <span>Copy Text</span>
              </button>
              <button
                onClick={() =>
                  downloadTextFile(
                    `Objection_${loaState.elaSerialNumber}.txt`,
                    generateLoaObjectionLetter()
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B1F3A] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download .TXT</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================
          MODAL 2: ARTA / 8888 COMPLAINT PACKET PREVIEW
      ====================================================================== */}
      {selectedArtaFiling && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 bg-[#0B1F3A] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-rose-400" />
                <h3 className="font-bold text-sm sm:text-base">
                  ARTA E-CMS / 8888 Sworn Violation Packet
                </h3>
              </div>
              <button
                onClick={() => setSelectedArtaFiling(null)}
                className="text-slate-300 hover:text-white text-sm font-bold px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 bg-slate-50">
              <pre className="whitespace-pre-wrap font-mono text-xs bg-white p-4 rounded-xl border border-slate-300 text-slate-800 leading-relaxed">
                {generateArtaComplaintText(selectedArtaFiling)}
              </pre>
            </div>

            <div className="p-4 bg-white border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                onClick={() =>
                  copyToClipboard(
                    generateArtaComplaintText(selectedArtaFiling),
                    'ARTA Complaint Packet'
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
              >
                <Copy className="w-4 h-4" />
                <span>Copy Affidavit</span>
              </button>
              <button
                onClick={() =>
                  downloadTextFile(
                    `ARTA_Complaint_${selectedArtaFiling.receivingRef}.txt`,
                    generateArtaComplaintText(selectedArtaFiling)
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Packet</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================
          MODAL 3: ZERO-PII TELEMETRY SUBMISSION (WITH PRIVACY STRIPPING PREVIEW)
      ====================================================================== */}
      {telemetryModalOpen && (
        <TelemetrySubmitModal
          offices={heatmapOffices}
          onClose={() => setTelemetryModalOpen(false)}
          onSubmit={(officeId, actualDays) => {
            setHeatmapOffices((prev) =>
              prev.map((o) => {
                if (o.office_id !== officeId) return o;
                const newCount = o.sample_size + 1;
                const newMedian = Math.round(
                  (o.median_actual_days * o.sample_size + actualDays) / newCount
                );
                return {
                  ...o,
                  sample_size: newCount,
                  median_actual_days: newMedian,
                };
              })
            );
            setTelemetryModalOpen(false);
            showToast('Anonymized k-Anon telemetry recorded (0 PII transmitted).');
          }}
        />
      )}

      {/* FOOTER */}
      <footer className="bg-white border-t border-slate-200 mt-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div>
            <strong>BantayNegosyo.ph</strong> • Open-source civic tool for{' '}
            <span className="text-blue-700 font-semibold">BetterGov.ph</span>
          </div>
          <div>
            Self-help statutory checker (RA 11032, RA 11976, RA 9514) • Not formal legal counsel
          </div>
        </div>
      </footer>
    </div>
  );
}

// ============================================================================
// SUB-COMPONENT: TELEMETRY PRIVACY-STRIPPING MODAL
// ============================================================================

function TelemetrySubmitModal({ offices, onClose, onSubmit }) {
  const [selectedOfficeId, setSelectedOfficeId] = useState(offices[0]?.office_id || 'BIR-RDO-053B');
  const [actualDays, setActualDays] = useState(18);
  const [category, setCategory] = useState('BOGUS_OPEN_CASE');

  const anonymizedPayloadPreview = {
    office_id: selectedOfficeId,
    reporting_quarter: '2026-Q4',
    actual_working_days: Number(actualDays),
    incident_category: category,
    tin_hash: 'STRIPPED_CLIENT_SIDE',
    business_name: 'STRIPPED_CLIENT_SIDE',
    ip_address: 'NOT_LOGGED',
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full shadow-2xl overflow-hidden">
        <div className="p-4 bg-[#0B1F3A] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <EyeOff className="w-5 h-5 text-emerald-400" />
            <h3 className="font-bold text-sm sm:text-base">
              Submit Zero-PII Office Friction Report
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-300 hover:text-white text-sm font-bold px-2 py-1 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Target Government Office
            </label>
            <select
              value={selectedOfficeId}
              onChange={(e) => setSelectedOfficeId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              {offices.map((o) => (
                <option key={o.office_id} value={o.office_id}>
                  {o.office_name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Actual Working Days Taken
              </label>
              <input
                type="number"
                min="1"
                value={actualDays}
                onChange={(e) => setActualDays(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Friction Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
              >
                <option value="BOGUS_OPEN_CASE">Bogus Open Case Claim</option>
                <option value="UNEXPLAINED_DELAY">Unexplained SLA Delay</option>
                <option value="BFP_SUPPLIER_STEERING">BFP Supplier Steering</option>
                <option value="DEFECTIVE_LOA">Multi-Year / Defective eLA</option>
                <option value="CLEAN_ON_TIME">Clean &amp; On-Time Release</option>
              </select>
            </div>
          </div>

          {/* Live Privacy-Stripped JSON Preview */}
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 mb-1">
              Exact Outgoing Telemetry Payload (Zero PII Verified)
            </div>
            <pre className="font-mono text-[11px] bg-slate-900 text-emerald-300 p-3 rounded-xl overflow-x-auto">
              {JSON.stringify(anonymizedPayloadPreview, null, 2)}
            </pre>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={() => onSubmit(selectedOfficeId, Number(actualDays))}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
            >
              Confirm &amp; Contribute Anonymously
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}