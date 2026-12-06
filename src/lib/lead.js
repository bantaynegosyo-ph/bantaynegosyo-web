// Builds the plain-text case summary that prefills the "Get help with this"
// form on each result screen. The visitor sees and can edit every word of it
// before anything is sent; nothing here leaves the device on its own.
import {
  auditBfpQuote,
  calculateWorkingDaysElapsed,
  validateBusinessClosureOpenCases,
  validateElectronicLOA,
} from './engine.js';
import { formatDate, peso } from './format.js';

export const LEAD_FORM_NAME = 'lead';

export {
  CONTACT_KEY,
  DEVICE_RETENTION_DAYS,
  PRIVACY,
  privacyPlaceholders,
  SENT_KEY,
  SERVER_RETENTION_DAYS,
} from './privacy.js';
import { DEVICE_RETENTION_DAYS } from './privacy.js';
// Bump when the consent wording in LeadForm.jsx changes, so each submission
// records which notice the person agreed to.
export const CONSENT_VERSION = '2026-12-06.2';

// Every field the form can send. public/__forms.html must list the same names.
// Longest accepted value per field; the inputs carry the same maxLength.
export const MAX_LENGTH = { name: 100, mobile: 20, email: 254, city: 100, details: 3000 };

export const LEAD_FIELDS = [
  'name',
  'mobile',
  'email',
  'contactVia',
  'city',
  'details',
  'check',
  'outcome',
  'consent',
  'consentVersion',
  'consentAt',
  'page',
];

const AGENCY = { LGU: 'City or municipal hall', BIR: 'BIR', BFP: 'Fire station (BFP)', OTHER: 'Government office' };
const TIER = { MICRO: 'Micro', SMALL: 'Small', MEDIUM: 'Medium or large' };

function closure(a) {
  const cases = Array.from({ length: a.caseCount }, (_, i) => a.allegedOpenCases[i] ?? {});
  const r = validateBusinessClosureOpenCases({ ...a, allegedOpenCases: cases });
  const bogus = r.flaggedCases.filter((c) => c.status === 'BOGUS_REMOVE_IMMEDIATELY').length;
  const over = r.potentialExtortionOverchargePhp;
  const outcome =
    over > 0
      ? `Asked ${peso(over)} more than the law allows`
      : bogus > 0
      ? `${bogus} open case(s) should be removed`
      : 'Amounts look within legal limits';
  const lines = [
    `I am closing my business with the BIR (${TIER[a.taxpayerTier] ?? 'size not given'}, sales last year ${peso(a.precedingYearGrossSalesPhp)}).`,
    `The BIR listed ${a.caseCount} open case(s): ${cases.map((c) => `Form ${c.taxForm || '?'} ${c.taxablePeriod || ''}`.trim()).join('; ')}.`,
    `They are asking for ${peso(r.totalQuotedPenaltyPhp)}. The check says the most I should pay is ${peso(r.totalMaxLawfulPenaltyPhp)}.`,
  ];
  if (bogus > 0) lines.push(`${bogus} of the cases look like they should be removed.`);
  if (a.hasActivePendingLoa) lines.push('I also have an open BIR audit (LOA).');
  return { outcome, lines };
}

function loa(a, today) {
  const r = validateElectronicLOA({ ...a, elaSerialNumber: a.elaSerialNumber || '' }, today);
  const outcome = r.isLegallyValid ? 'Audit letter looks valid' : `Audit letter has ${r.flags.length} problem(s)`;
  const lines = [
    `I received a BIR audit letter (LOA/eLA)${a.elaSerialNumber ? ` no. ${a.elaSerialNumber}` : ''}${
      a.taxableYearsCovered.length ? ` covering ${a.taxableYearsCovered.join(', ')}` : ''
    }.`,
  ];
  if (a.dateServed) lines.push(`It was served on ${formatDate(a.dateServed)}.`);
  lines.push(
    r.isLegallyValid
      ? 'The check found no problems, but I would like advice on the audit.'
      : `The check found: ${r.flags.map((f) => f.title).join('; ')}.`
  );
  return { outcome, lines };
}

function bfp(a) {
  const r = auditBfpQuote(a);
  const over = r.estimatedOverchargePhp;
  const outcome = over > 0 ? `Fire safety quote may be ${peso(over)} too high` : 'Fire safety quote looks fair';
  const lines = [
    `I got a fire safety equipment quote for my ${a.floorAreaSqm || '?'} sq m business.`,
    `The quote totals ${peso(r.totalQuotedPhp)}. The fair market estimate is ${peso(r.totalLawfulMarketPhp)}.`,
  ];
  if (over > 0) lines.push(`That may be ${peso(over)} too much.`);
  return { outcome, lines };
}

function delay(a, today) {
  const elapsed = calculateWorkingDaysElapsed(a.dateSubmitted, today);
  const overdue = elapsed - a.statutoryDays;
  const outcome = overdue > 0 ? `Application ${overdue} working day(s) overdue` : 'Application still within deadline';
  const lines = [
    `I applied for "${a.transactionTitle || 'a permit'}" at ${a.officeName || AGENCY[a.agency] || 'a government office'}${
      a.dateSubmitted ? ` on ${formatDate(a.dateSubmitted)}` : ''
    }.`,
    overdue > 0
      ? `It is ${overdue} working day(s) past the ${a.statutoryDays}-day legal deadline.`
      : `It has been ${elapsed} of the ${a.statutoryDays} working days allowed.`,
  ];
  if (a.receivingRef) lines.push(`Reference no.: ${a.receivingRef}.`);
  return { outcome, lines };
}

const BUILDERS = { closure, loa, bfp, delay };

// Returns { outcome, details } for a finished check. Never throws: a summary
// that cannot be built just falls back to a blank note the person can fill in.
export function leadSummary(flowId, answers, today) {
  try {
    const { outcome, lines } = BUILDERS[flowId](answers, today);
    return { outcome, details: [...lines, '', 'Please help me with the next steps.'].join('\n') };
  } catch {
    return { outcome: '', details: '' };
  }
}

const PH_MOBILE = /^(\+?63|0)9\d{9}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const normalizeMobile = (v) => String(v ?? '').replace(/[\s()-]/g, '');
// Any value as a trimmed string, so missing or odd fields never throw.
const text = (v) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '');

// Returns an object of field -> message for anything that needs fixing.
export function leadErrors(input) {
  const lead = input ?? {};
  const errors = {};
  if (!text(lead.name)) errors.name = 'Please enter your name.';
  const mobile = normalizeMobile(text(lead.mobile));
  const email = text(lead.email);
  if (!mobile && !email) errors.mobile = 'Please give a mobile number or an email so we can reach you.';
  if (mobile && !PH_MOBILE.test(mobile)) errors.mobile = 'Please enter a PH mobile number, for example 0917 123 4567.';
  if (email && !EMAIL.test(email)) errors.email = 'Please check your email address.';
  if (lead.contactVia === 'email' && !email) errors.email = 'Please add your email, or choose another way to reach you.';
  if (lead.consent !== true) errors.consent = 'Please tick the box so we are allowed to contact you.';
  // A too-long value gets the length message, not a format one.
  for (const [key, max] of Object.entries(MAX_LENGTH)) {
    if (String(lead[key] ?? '').length > max) errors[key] = `Please keep this under ${max} characters.`;
  }
  return errors;
}

// With only an email given, email is the one way we can reach them,
// whatever channel is selected.
export const contactViaFor = (lead) => {
  if (!normalizeMobile(text(lead?.mobile)) && text(lead?.email)) return 'email';
  return CONTACT_CHANNELS.includes(lead?.contactVia) ? lead.contactVia : BLANK_CONTACT.contactVia;
};

// URL-encoded body for Netlify Forms (it does not accept JSON).
export function leadBody(input, extra) {
  const lead = input ?? {};
  const body = new URLSearchParams({ 'form-name': LEAD_FORM_NAME, 'bot-field': text(lead.botField) });
  const values = {
    name: text(lead.name),
    mobile: normalizeMobile(text(lead.mobile)),
    email: text(lead.email),
    contactVia: contactViaFor(lead),
    city: text(lead.city),
    details: text(lead.details),
    consent: lead.consent === true ? 'yes' : 'no',
    consentVersion: CONSENT_VERSION,
    consentAt: lead.consent === true ? text(lead.consentAt) : '',
    ...extra,
  };
  for (const key of LEAD_FIELDS) body.set(key, values[key] ?? '');
  return body.toString();
}

const DAY_MS = 24 * 60 * 60 * 1000;
const isFresh = (iso, now, days) => {
  const t = Date.parse(iso);
  return Number.isFinite(t) && t <= now + DAY_MS && now - t < days * DAY_MS;
};

export const BLANK_CONTACT = { name: '', mobile: '', email: '', contactVia: 'call', city: '' };
export const CONTACT_CHANNELS = ['call', 'sms', 'viber', 'email'];

// Contact details saved on this device, or null when none were saved, they
// are malformed, or they are older than DEVICE_RETENTION_DAYS.
export function readSavedContact(saved, now = Date.now()) {
  if (!saved || typeof saved !== 'object' || !isFresh(saved.savedAt, now, DEVICE_RETENTION_DAYS)) return null;
  const contact = { ...BLANK_CONTACT };
  for (const k of Object.keys(BLANK_CONTACT)) {
    if (typeof saved[k] === 'string') contact[k] = saved[k].slice(0, MAX_LENGTH[k] ?? 100);
  }
  if (!CONTACT_CHANNELS.includes(contact.contactVia)) contact.contactVia = BLANK_CONTACT.contactVia;
  return contact;
}

// "Already sent" marks, keeping only fresh ones in the current shape.
export function readSentMarks(saved, now = Date.now()) {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {};
  return Object.fromEntries(
    Object.entries(saved).filter(
      ([, v]) => v && typeof v.caseKey === 'string' && isFresh(v.at, now, DEVICE_RETENTION_DAYS)
    )
  );
}

// A short fingerprint of the case summary, so the device remembers which case
// was sent without keeping the case text itself (FNV-1a, 32 bit).
export function caseKey(text) {
  let h = 0x811c9dc5;
  for (const ch of String(text)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}
