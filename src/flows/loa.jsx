// A flow module exports one plain object that bundles its questions and its
// result screen, so this file is not a components-only module.
/* oxlint-disable react/only-export-components */
import { useMemo } from 'react';
import { XCircle } from 'lucide-react';
import {
  DEFAULT_LOA_STATE,
  generateLoaObjectionLetter,
  validateElectronicLOA,
} from '../lib/engine.js';
import { formatDate } from '../lib/format.js';
import { Letter, NextSteps, Section } from '../components/ui.jsx';
import { ResultHeading } from './shared.jsx';

const OTHER = '__other__';

const PLAIN = {
  'LOA-000': 'The letter is missing required parts',
  'LOA-001': 'It covers more than one tax year',
  'LOA-002': 'The person examining you is not named on the letter',
  'LOA-002B': 'The replacement letter adds new years or taxes',
  'LOA-003': 'A year on the letter was already audited',
  'LOA-004': 'It is too late for the BIR to assess these years',
  'LOA-005': 'It was given to you more than 30 days after it was issued',
};

function yearOptions(today) {
  const thisYear = Number(today.slice(0, 4));
  return Array.from({ length: 6 }, (_, i) => thisYear - 6 + i).map((y) => ({ value: y, label: String(y) }));
}

function steps(a, today) {
  return [
    {
      id: 'serial',
      title: 'What is the serial number on the letter?',
      help: 'It usually starts with “eLA” and is printed near the top. Leave it blank if there is none.',
      field: 'text',
      placeholder: 'e.g. eLA202600048192',
      required: false,
      get: (x) => x.elaSerialNumber,
      set: (x, v) => ({ ...x, elaSerialNumber: v }),
      summary: (x) => x.elaSerialNumber || 'No serial number',
    },
    {
      id: 'formalities',
      title: 'Does it have the official BIR header and an approving official’s signature?',
      help: 'A valid letter is system-generated and signed by a Regional Director or higher.',
      field: 'yesno',
      noHint: 'One or both are missing',
      get: (x) =>
        x.hasOfficialHeaderLabel === undefined ? undefined : x.hasOfficialHeaderLabel && x.hasApprovingOfficialSignature,
      set: (x, v) => ({ ...x, hasOfficialHeaderLabel: v, hasApprovingOfficialSignature: v }),
    },
    {
      id: 'years',
      title: 'Which tax years does the letter cover?',
      help: 'Select every year printed on the letter.',
      field: 'multi',
      options: yearOptions(today),
      get: (x) => x.taxableYearsCovered,
      set: (x, v) => ({
        ...x,
        taxableYearsCovered: v,
        priorCompletedAuditYears: x.priorCompletedAuditYears.filter((y) => v.includes(y)),
      }),
      requiredMessage: 'Please select at least one year.',
    },
    {
      id: 'replacement',
      title: 'Does the letter say it is a “Replacement eLA”?',
      help: 'A replacement letter is issued when a new officer takes over an existing audit.',
      field: 'yesno',
      get: (x) => x.isReplacementEla,
      // A normal letter has no replacement scope to check, so clear any earlier answer.
      set: (x, v) => ({ ...x, isReplacementEla: v, replacementMaintainsExactScope: v ? x.replacementMaintainsExactScope : true }),
    },
    ...(a.isReplacementEla
      ? [
          {
            id: 'scope',
            title: 'Does it cover exactly the same years and taxes as the original letter?',
            field: 'yesno',
            noHint: 'It adds years or taxes',
            get: (x) => x.replacementMaintainsExactScope,
            set: (x, v) => ({ ...x, replacementMaintainsExactScope: v }),
          },
        ]
      : []),
    {
      id: 'named',
      title: 'Which officers are named on the letter?',
      help: 'Type each name and tap “Add name”.',
      field: 'names',
      placeholder: 'Officer’s name',
      get: (x) => x.namedOfficersOnEla,
      // If the chosen examiner is no longer on the list, that answer no longer applies.
      set: (x, v) => ({
        ...x,
        namedOfficersOnEla: v,
        examiningOfficerName:
          x.examinerIsOther || v.includes(x.examiningOfficerName) ? x.examiningOfficerName : '',
      }),
      requiredMessage: 'Please add at least one name, then continue.',
    },
    {
      id: 'examiner',
      title: 'Who is actually examining your books?',
      field: 'choice',
      options: [
        ...a.namedOfficersOnEla.map((n) => ({ value: n, label: n })),
        { value: OTHER, label: 'Someone not on the letter' },
      ],
      get: (x) => (x.examinerIsOther ? OTHER : x.namedOfficersOnEla.includes(x.examiningOfficerName) ? x.examiningOfficerName : undefined),
      set: (x, v) =>
        v === OTHER
          ? { ...x, examinerIsOther: true, examiningOfficerName: '' }
          : { ...x, examinerIsOther: false, examiningOfficerName: v },
      summary: (x) => x.examiningOfficerName || 'Someone not on the letter',
    },
    ...(a.examinerIsOther
      ? [
          {
            id: 'examinerName',
            title: 'What is the name of the person examining you?',
            help: 'Leave it blank if they did not say.',
            field: 'text',
            required: false,
            placeholder: 'Their name',
            get: (x) => x.examiningOfficerName,
            set: (x, v) => ({ ...x, examiningOfficerName: v }),
          },
        ]
      : []),
    {
      id: 'issued',
      title: 'What date was the letter issued?',
      help: 'Look for the date printed on the letter itself.',
      field: 'date',
      max: today,
      get: (x) => x.dateIssued,
      set: (x, v) => ({ ...x, dateIssued: v }),
      summary: (x) => formatDate(x.dateIssued),
    },
    {
      id: 'served',
      title: 'What date did you receive it?',
      field: 'date',
      max: today,
      get: (x) => x.dateServed,
      set: (x, v) => ({ ...x, dateServed: v }),
      validate: (v, x) => (x.dateIssued && v < x.dateIssued ? 'This date is before the letter was issued.' : null),
      summary: (x) => formatDate(x.dateServed),
    },
    {
      id: 'prior',
      title: 'Were any of these years already audited before?',
      help: 'For example, you received a Termination Letter for that year.',
      field: 'multi',
      options: a.taxableYearsCovered.map((y) => ({ value: y, label: String(y) })),
      noneLabel: 'None of them',
      required: false,
      get: (x) => x.priorCompletedAuditYears,
      set: (x, v) => ({ ...x, priorCompletedAuditYears: v }),
    },
    {
      id: 'waiver',
      title: 'Have you signed a waiver that gives the BIR more time to audit?',
      help: 'It is called a “Waiver of the Defense of Prescription” or “Waiver of the Statute of Limitations”.',
      field: 'yesno',
      get: (x) => x.hasValidSignedWaiver,
      set: (x, v) => ({ ...x, hasValidSignedWaiver: v }),
    },
    {
      id: 'fraud',
      title: 'Has the BIR accused you in writing of fraud or of hiding more than 30% of sales?',
      field: 'yesno',
      noHint: 'Not that I know of',
      get: (x) => x.allegesFraudOr30PctUnderdeclaration,
      set: (x, v) => ({ ...x, allegesFraudOr30PctUnderdeclaration: v }),
    },
  ];
}

function Result({ answers, today, headingRef }) {
  const loa = useMemo(
    () => ({ ...answers, elaSerialNumber: answers.elaSerialNumber || '' }),
    [answers]
  );
  const r = useMemo(() => validateElectronicLOA(loa, today), [loa, today]);
  const n = r.flags.length;

  return (
    <>
      <ResultHeading
        headingRef={headingRef}
        eyebrow="Your result"
        tone={r.isLegallyValid ? 'good' : 'bad'}
        title={
          r.isLegallyValid
            ? 'This letter looks valid'
            : `This letter has ${n} serious ${n === 1 ? 'problem' : 'problems'}`
        }
      >
        {r.isLegallyValid
          ? 'The format, officer names and audit years follow the rules we check. Cooperate with the named officer and keep copies of everything you hand over.'
          : 'You can object in writing before you hand over your books. We wrote the letter for you below.'}
      </ResultHeading>

      {!r.isLegallyValid && (
        <>
          <Section title="What we found">
            <ul className="space-y-4">
              {r.flags.map((f) => (
                <li key={f.ruleId} className="space-y-2 rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="flex gap-2 text-lg font-semibold text-slate-900">
                    <XCircle className="mt-1 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
                    {PLAIN[f.ruleId] ?? f.title}
                  </p>
                  <p className="text-base leading-relaxed text-slate-700">{f.explanation}</p>
                  <p className="text-base leading-relaxed text-slate-700">
                    <strong className="font-semibold text-slate-900">What to do: </strong>
                    {f.recommendedAction}
                  </p>
                  <p className="text-sm text-slate-500">Legal basis: {f.legalBasis}</p>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Your objection letter">
            <p className="text-base text-slate-600">
              Fill in your name, TIN and business name where marked, sign it, and submit it to the
              Revenue District Office. Keep a stamped receiving copy.
            </p>
            <Letter
              title="objection letter"
              text={generateLoaObjectionLetter(loa, r, today)}
              filename={`Objection_${loa.elaSerialNumber || 'eLA'}.txt`}
            />
          </Section>
        </>
      )}

      <Section title="What to do next">
        <NextSteps
          steps={
            r.isLegallyValid
              ? [
                  'Deal only with the officers named on the letter.',
                  'Hand over copies, not originals, and ask for a receipt listing every document.',
                  'Do not sign a waiver giving the BIR more time unless your accountant or lawyer agrees.',
                ]
              : [
                  'Do not hand over your books yet.',
                  'Submit the objection letter to the Revenue District Office and keep a stamped copy.',
                  'Verify the serial number with the Office of the Regional Director.',
                  'Talk to your accountant or a lawyer before signing anything.',
                ]
          }
        />
      </Section>
    </>
  );
}

export const loaFlow = {
  id: 'loa',
  title: 'Checking a BIR audit letter',
  storageKey: 'bn_v2_loa',
  initial: {
    elaSerialNumber: '',
    hasOfficialHeaderLabel: undefined,
    hasApprovingOfficialSignature: undefined,
    taxableYearsCovered: [],
    dateIssued: '',
    dateServed: '',
    examiningOfficerName: '',
    examinerIsOther: false,
    namedOfficersOnEla: [],
    isReplacementEla: undefined,
    replacementMaintainsExactScope: true,
    priorCompletedAuditYears: [],
    hasValidSignedWaiver: undefined,
    allegesFraudOr30PctUnderdeclaration: undefined,
  },
  example: { ...DEFAULT_LOA_STATE, examinerIsOther: true },
  normalize: (a) => ({
    ...a,
    elaSerialNumber: String(a.elaSerialNumber ?? ''),
    examiningOfficerName: String(a.examiningOfficerName ?? ''),
    taxableYearsCovered: a.taxableYearsCovered.filter(Number.isInteger),
    priorCompletedAuditYears: a.priorCompletedAuditYears.filter(Number.isInteger),
    namedOfficersOnEla: a.namedOfficersOnEla.filter((n) => typeof n === 'string' && n.trim()),
  }),
  steps,
  Result,
};
