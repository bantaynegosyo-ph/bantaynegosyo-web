// Where each rule set and data set in the app comes from, and when a person
// last checked it against that source.
//
// Two weekly GitHub Actions read this file (.github/workflows/rule-watch.yml):
//   - The stale-data alarm opens an issue for any entry whose lastVerified
//     date is missing or older than STALE_AFTER_DAYS. `npm run build` prints
//     the same warning.
//   - The rule-change watch scans official sites for new issuances that match
//     an entry's watch patterns and opens an issue for a person to review.
// Neither one changes a rule. Only a person does, by editing engine.js.
//
// After you check an entry against its sources, set lastVerified to that
// day's date (YYYY-MM-DD) and verifiedBy to your name or GitHub login.
// lastVerified is null until someone has done that check for the first time.
//
// This file is plain JavaScript with no imports so that Node scripts and
// vite.config.js can load it as well as the app.

export const STALE_AFTER_DAYS = 183; // about 6 months

export const RULE_SOURCES = [
  {
    id: 'closure-filing-penalties',
    name: 'Business closure: open cases, filing obligations and compromise penalties',
    usedBy: ['validateBusinessClosureOpenCases (CLO-001 to CLO-005)', 'Closure check'],
    addedOn: '2026-12-05',
    lastVerified: null,
    verifiedBy: null,
    sources: [
      'BIR RMC No. 47-2026 (no mandatory audit and 3-working-day tax clearance when sales are ₱3M or less and assets ₱8M or less)',
      'BIR RMO No. 7-2015 (₱1,000 minimum compromise penalty; used only for no-tax-due returns)',
      'RA 11976, Ease of Paying Taxes Act, and RR No. 6-2024 (50% lower compromise penalties for micro and small taxpayers)',
      'RR No. 8-2024 (micro, small, medium and large taxpayer tiers)',
      'NIRC Sec. 236 (registration)',
    ],
    watch: [
      'cancellation of (?:business |tax )?registration',
      'closure of business',
      'BIR Form (?:No\\.? )?1905',
      'open cases?',
      'tax clearance',
      'compromise (?:penalt|settlement)',
      'schedule of compromise',
      'Ease of Paying Taxes',
      'EOPT',
      'RA (?:No\\.? )?11976',
      'micro and small taxpayers?',
      'administrative penalt',
      'non-filing',
    ],
  },
  {
    id: 'loa-rules',
    name: 'Letters of Authority (eLA): validity, scope and prescription',
    usedBy: ['validateElectronicLOA (LOA-000 to LOA-004)', 'generateLoaObjectionLetter', 'LOA check'],
    addedOn: '2026-12-05',
    lastVerified: null,
    verifiedBy: null,
    sources: [
      'BIR RMO No. 1-2026 (single-taxable-year eLA)',
      'BIR RMC No. 14-2026 (replacement eLA)',
      'BIR RMC No. 82-2022 (30-day service rule removed; late service is not a ground to refuse an eLA)',
      'NIRC Sec. 6(A), 13, 203 and 235',
      "CIR v. McDonald's Philippines Realty Corp., G.R. No. 242670",
    ],
    watch: [
      'letters? of authority',
      '\\beLA\\b',
      '\\bLOAs?\\b',
      'tax audit',
      'audit (?:program|framework|policy)',
      'examination of (?:books|taxpayers)',
      'once-a-year',
      'prescriptive period',
      'waiver of (?:the )?(?:defense of )?(?:the )?statute of limitations',
      'revenue officers?',
    ],
  },
  {
    id: 'arta-processing-limits',
    name: 'ARTA processing limits: 3, 7 and 20 working days',
    usedBy: ['Delay check (DAYS_BY_COMPLEXITY in src/flows/delay.jsx)', 'generateArtaComplaintText'],
    addedOn: '2026-12-05',
    lastVerified: null,
    verifiedBy: null,
    sources: [
      'RA 11032, Ease of Doing Business and Efficient Government Service Delivery Act, Sec. 9, 10 and 21',
      'RA 11032 Implementing Rules and Regulations',
    ],
    watch: [
      'RA (?:No\\.? )?11032',
      'Ease of Doing Business',
      'processing (?:time|period)',
      'automatic (?:approval|extension)',
      "citizen'?s charter",
      'red tape',
      'zero contact',
      'highly technical',
    ],
  },
  {
    id: 'bfp-fire-code',
    name: 'Fire Code minimum equipment and FSIC rules',
    usedBy: ['Fire safety quote check (advice only: the app does not compute required quantities)'],
    addedOn: '2026-12-05',
    lastVerified: null,
    verifiedBy: null,
    sources: [
      'RA 9514, Fire Code of the Philippines, and its 2019 Revised IRR (Sec. 10.2.5 and 10.2.6)',
    ],
    watch: [
      'Fire Code',
      'RA (?:No\\.? )?9514',
      'Fire Safety Inspection Certificate',
      '\\bFSIC\\b',
      '\\bFSEC\\b',
      'fire safety (?:inspection|evaluation|clearance)',
      'fire extinguishers?',
      'emergency lights?',
      'exit signs?',
      'smoke detectors?',
      'fire safety (?:fees?|standards?)',
    ],
  },
  {
    id: 'bfp-price-benchmarks',
    name: 'Typical store prices for fire safety equipment (estimates, not legal limits)',
    usedBy: ['BFP_BENCHMARKS in engine.js', 'Fire safety quote check'],
    addedOn: '2026-12-05',
    lastVerified: null,
    verifiedBy: null,
    sources: [
      'DTI Bureau of Philippine Standards (PS/ICC marks only; DTI publishes no prices for these items)',
      'Retail prices from at least two hardware stores, noted in the pull request that changes them',
    ],
    watch: [
      'price (?:monitoring|guide|freeze)',
      'suggested retail price',
      'fire extinguishers?',
    ],
  },
  {
    id: 'office-deadlines',
    name: 'Official processing times on the Offices page (Citizen\'s Charters)',
    usedBy: ['OFFICE_DEADLINES and LEGAL_MAXIMUM in src/lib/office-deadlines.js', 'Offices page'],
    addedOn: '2026-12-06',
    lastVerified: null,
    verifiedBy: null,
    sources: [
      'RA 11032, Sec. 6 and 9',
      'BIR Citizen\'s Charter, 2026 edition',
      'BIR RMC No. 47-2026',
      'Quezon City BPLD Citizen\'s Charter',
      'Municipality of Angono Citizen\'s Charter (BFP FSIC for business permit)',
    ],
    // Citizen's Charter and processing-time issuances are already watched
    // under arta-processing-limits; these catch permit-specific ones.
    watch: ['business permits?', '\\bBPL[OD]\\b', 'business one[- ]stop shop'],
  },
  {
    id: 'ph-holidays',
    name: 'Philippine regular holidays and special non-working days',
    usedBy: ['PH_NON_WORKING_DAYS (every working-day count)'],
    addedOn: '2026-12-05',
    lastVerified: null,
    verifiedBy: null,
    sources: [
      'Proclamation No. 1006, s. 2025 (2026 holidays)',
      'Proclamation No. 1427, s. 2026 (2027 holidays)',
      "Separate proclamations for Eid'l Fitr and Eid'l Adha each year",
    ],
    // Day-to-day holiday changes are left to the separate holiday check, so
    // this entry has no watch patterns.
    watch: [],
  },
];

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function isoToUtcMs(iso) {
  return Date.parse(`${iso}T00:00:00Z`);
}

// Whole days from fromIso to toIso (both YYYY-MM-DD).
export function daysBetween(fromIso, toIso) {
  return Math.round((isoToUtcMs(toIso) - isoToUtcMs(fromIso)) / 86400000);
}

// Entries that need a person to check them again, oldest first. Entries that
// were never verified come first.
export function findStaleSources(todayIso, sources = RULE_SOURCES, maxAgeDays = STALE_AFTER_DAYS) {
  return sources
    .map((s) => {
      if (!s.lastVerified) {
        return { ...s, ageDays: null, reason: `never verified (added ${s.addedOn})` };
      }
      const ageDays = daysBetween(s.lastVerified, todayIso);
      if (ageDays > maxAgeDays) {
        return { ...s, ageDays, reason: `last verified ${s.lastVerified}, ${ageDays} days ago` };
      }
      return null;
    })
    .filter(Boolean)
    .sort((a, b) => (b.ageDays ?? Infinity) - (a.ageDays ?? Infinity));
}

// Problems with the registry itself, as strings. Empty when it is valid.
export function checkRuleSources(sources = RULE_SOURCES, todayIso) {
  const problems = [];
  const ids = new Set();
  for (const s of sources) {
    const where = s.id || s.name || '(entry without id)';
    if (!s.id || !/^[a-z0-9-]+$/.test(s.id)) problems.push(`${where}: id must be lowercase-with-dashes`);
    if (ids.has(s.id)) problems.push(`${where}: duplicate id`);
    ids.add(s.id);
    if (!s.name) problems.push(`${where}: missing name`);
    if (!Array.isArray(s.sources) || s.sources.length === 0) problems.push(`${where}: needs at least one source`);
    if (!ISO_DATE.test(s.addedOn || '')) problems.push(`${where}: addedOn must be YYYY-MM-DD`);
    if (s.lastVerified !== null) {
      if (!ISO_DATE.test(s.lastVerified || '') || Number.isNaN(isoToUtcMs(s.lastVerified))) {
        problems.push(`${where}: lastVerified must be YYYY-MM-DD or null`);
      } else if (todayIso && s.lastVerified > todayIso) {
        problems.push(`${where}: lastVerified is in the future`);
      }
      if (!s.verifiedBy) problems.push(`${where}: say who verified it in verifiedBy`);
    }
    if (!Array.isArray(s.watch)) problems.push(`${where}: watch must be a list (it can be empty)`);
    for (const p of s.watch || []) {
      try {
        new RegExp(p, 'i');
      } catch {
        problems.push(`${where}: watch pattern is not a valid regular expression: ${p}`);
      }
    }
  }
  return problems;
}
