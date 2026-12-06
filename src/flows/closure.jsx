// A flow module exports one plain object that bundles its questions and its
// result screen, so this file is not a components-only module.
/* oxlint-disable react/only-export-components */
import { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, FileWarning, Info, ShieldCheck, Store, Building, Factory } from 'lucide-react';
import { DEFAULT_CLOSURE_STATE, validateBusinessClosureOpenCases } from '../lib/engine.js';
import { peso } from '../lib/format.js';
import { Callout, Disclosure, NextSteps, NumberCompare, Section } from '../components/ui.jsx';
import { ResultHeading } from './shared.jsx';
import { keepObjects } from '../lib/steps.js';

const blankCase = (i) => ({
  caseId: `OC-${i + 1}`,
  taxForm: '',
  taxablePeriod: '',
  dueDate: '',
  isFormListedOnCor2303: undefined,
  isAfterForm1905ClosureFiling: undefined,
  hasEbirOrEfpsConfirmation: undefined,
  isZeroNilTransactionPeriod: undefined,
  rdoQuotedPenaltyPhp: '',
});

const getCase = (a, i) => a.allegedOpenCases[i] ?? blankCase(i);

const setCase = (a, i, patch) => {
  const cases = Array.from({ length: Math.max(a.caseCount, i + 1) }, (_, k) => getCase(a, k));
  cases[i] = { ...cases[i], ...patch };
  return { ...a, allegedOpenCases: cases };
};

const formLabel = (c) => (c.taxForm ? `Form ${c.taxForm}` : 'this form');

// Plain-language headlines for each rule the engine checks.
const PLAIN = {
  'CLO-001': 'You were never required to file this form',
  'CLO-002': 'You already filed this. It is a BIR system error.',
  'CLO-003': 'This is after you applied to close',
  'CLO-004': 'The penalty quoted is higher than our estimate',
};

function caseSteps(a, i) {
  const c = getCase(a, i);
  const section = a.caseCount > 1 ? `Open case ${i + 1} of ${a.caseCount}` : 'Your open case';
  const field = (key) => ({ get: (x) => getCase(x, i)[key], set: (x, v) => setCase(x, i, { [key]: v }) });
  return [
    {
      id: `case${i}-form`,
      section,
      title: 'Which tax form is listed?',
      help: 'Copy the form number from the open-case list the BIR gave you, for example 2551Q or 0619E.',
      field: 'text',
      placeholder: 'e.g. 2551Q',
      ...field('taxForm'),
      set: (x, v) => setCase(x, i, { taxForm: v.toUpperCase().replace(/^FORM\s*/, '') }),
    },
    {
      id: `case${i}-period`,
      section,
      title: `Which period is ${formLabel(c)} for?`,
      help: 'Type it as it appears on the list, for example 2024-Q1 or March 2024.',
      field: 'text',
      placeholder: 'e.g. 2024-Q1',
      get: (x) => getCase(x, i).taxablePeriod,
      set: (x, v) => {
        const year = v.match(/(19|20)\d{2}/)?.[0];
        return setCase(x, i, { taxablePeriod: v, dueDate: year ? `${year}-12-31` : '' });
      },
      validate: (v) => (/(19|20)\d{2}/.test(v) ? null : 'Please include the year, for example 2024-Q1.'),
    },
    {
      id: `case${i}-amount`,
      section,
      title: `How much is the BIR asking you to pay for ${formLabel(c)}?`,
      help: 'Enter the penalty or compromise amount they quoted. Enter 0 if they did not give one.',
      field: 'number',
      prefix: '₱',
      placeholder: '0',
      ...field('rdoQuotedPenaltyPhp'),
    },
    {
      id: `case${i}-cor`,
      section,
      title: `Is ${formLabel(c)} listed on your Certificate of Registration?`,
      help: 'This is BIR Form 2303, usually framed at your store. Look at the list of tax types and forms.',
      field: 'yesno',
      noHint: 'It is not on my 2303',
      ...field('isFormListedOnCor2303'),
    },
    {
      id: `case${i}-receipt`,
      section,
      title: 'Did you already file it online and get a confirmation email?',
      help: 'For example, the eBIRForms or eFPS email that says your return was received.',
      field: 'yesno',
      yesHint: 'I have the confirmation',
      ...field('hasEbirOrEfpsConfirmation'),
    },
    {
      id: `case${i}-nil`,
      section,
      title: 'Did your business have zero sales in that period?',
      help: 'Answer yes if there were no sales or no operations at all during that time.',
      field: 'yesno',
      ...field('isZeroNilTransactionPeriod'),
    },
    {
      id: `case${i}-after`,
      section,
      title: 'Is this period after you filed your closure form (BIR Form 1905)?',
      help: 'Check the receiving stamp date on your copy of Form 1905.',
      field: 'yesno',
      ...field('isAfterForm1905ClosureFiling'),
    },
  ];
}

function steps(a) {
  return [
    {
      id: 'tier',
      title: 'How big is your business?',
      help: 'Based on your yearly sales. Micro and small businesses get 50% off most BIR penalties.',
      field: 'choice',
      options: [
        { value: 'MICRO', label: 'Micro', hint: 'Less than ₱3 million a year', icon: Store },
        { value: 'SMALL', label: 'Small', hint: '₱3 million to ₱20 million a year', icon: Building },
        { value: 'MEDIUM', label: 'Medium or large', hint: 'More than ₱20 million a year', icon: Factory },
      ],
      get: (x) => x.taxpayerTier,
      set: (x, v) => ({ ...x, taxpayerTier: v }),
    },
    {
      id: 'sales',
      title: 'What were your total sales last year?',
      help: 'Your gross sales before expenses. An estimate is fine.',
      field: 'number',
      prefix: '₱',
      placeholder: '0',
      get: (x) => x.precedingYearGrossSalesPhp,
      set: (x, v) => ({ ...x, precedingYearGrossSalesPhp: v }),
    },
    {
      id: 'assets',
      title: 'Are your business assets worth ₱8 million or less?',
      help: 'Everything the business owns, such as cash, stock and equipment, at the time you close. An estimate is fine.',
      field: 'yesno',
      yesHint: '₱8 million or less',
      noHint: 'More than ₱8 million',
      get: (x) => x.assetsWithin8M,
      set: (x, v) => ({ ...x, assetsWithin8M: v }),
    },
    {
      id: 'loa',
      title: 'Are you being audited by the BIR right now?',
      help: 'Answer yes if you received a Letter of Authority (LOA or eLA) that is still open.',
      field: 'yesno',
      get: (x) => x.hasActivePendingLoa,
      set: (x, v) => ({ ...x, hasActivePendingLoa: v }),
    },
    {
      id: 'count',
      title: 'How many open cases are on the BIR list?',
      help: 'Count each line on the list of unfiled returns the BIR gave you.',
      field: 'counter',
      min: 1,
      max: 12,
      unit: (n) => (n === 1 ? 'open case' : 'open cases'),
      get: (x) => x.caseCount,
      set: (x, v) => ({ ...x, caseCount: v, allegedOpenCases: x.allegedOpenCases.slice(0, v) }),
    },
    ...Array.from({ length: a.caseCount }, (_, i) => caseSteps(a, i)).flat(),
  ];
}

function Result({ answers, headingRef }) {
  const input = useMemo(
    () => ({
      ...answers,
      allegedOpenCases: Array.from({ length: answers.caseCount }, (_, i) => getCase(answers, i)),
    }),
    [answers]
  );
  const r = useMemo(() => validateBusinessClosureOpenCases(input), [input]);
  const bogus = r.flaggedCases.filter((c) => c.status === 'BOGUS_REMOVE_IMMEDIATELY').length;
  const over = r.potentialExtortionOverchargePhp;
  const unknown = r.needsComputationCount;

  return (
    <>
      <ResultHeading
        headingRef={headingRef}
        eyebrow="Your result"
        tone={over > 0 || bogus > 0 ? 'bad' : 'good'}
        title={
          over > 0
            ? `The BIR may be asking ${peso(over)} more than our estimate`
            : bogus > 0
            ? `${bogus} of your open cases may not apply to you`
            : unknown > 0
            ? 'Ask the BIR how these amounts were computed'
            : 'The amounts look in line with our estimate'
        }
      >
        {over > 0 || bogus > 0
          ? 'Here is what to check, and what to bring to the BIR office.'
          : 'You can settle these cases. Pay only through a bank or official e-payment channel.'}
      </ResultHeading>

      {r.estimableQuotedPhp > 0 || r.totalMaxLawfulPenaltyPhp > 0 || bogus > 0 ? (
        <NumberCompare
          leftLabel={unknown > 0 ? 'BIR is asking (cases we can estimate)' : 'BIR is asking for'}
          left={peso(r.estimableQuotedPhp)}
          rightLabel="Our estimate"
          right={peso(r.totalMaxLawfulPenaltyPhp)}
        />
      ) : null}

      {unknown > 0 && (
        <Callout tone="info" icon={Info} title={`We can't estimate ${unknown === 1 ? '1 case' : `${unknown} cases`}`}>
          For a return with tax due, you owe the tax plus a surcharge (10% for micro and small
          taxpayers), interest and a compromise penalty. That depends on the tax amount, so ask the
          BIR for a written computation on BIR Form 0605 and check it with your accountant.
        </Callout>
      )}

      {r.eligibleFor3DayFastTrackClearance ? (
        <Callout tone="good" icon={ShieldCheck} title="You may qualify for a 3-day tax clearance">
          Your sales were ₱3 million or less, your assets are ₱8 million or less, and you are not
          being audited. Under BIR RMC No. 47-2026 you are not subject to a mandatory audit, and the
          BIR should release your tax clearance within 3 working days after you hand in complete
          documents and pay any amounts you owe.
        </Callout>
      ) : (
        <Callout tone="info" icon={Info} title="Standard closure process">
          The 3-day clearance applies only when last year’s sales were ₱3 million or less, assets are
          ₱8 million or less, and there is no open audit. Otherwise the BIR may audit before it
          issues your tax clearance. You still only pay for valid open cases.
        </Callout>
      )}

      <Section title="Each open case">
        <ul className="space-y-4">
          {r.flaggedCases.map((c, i) => {
            const isBogus = c.status === 'BOGUS_REMOVE_IMMEDIATELY';
            const isUnknown = c.status === 'NEEDS_COMPUTATION';
            const isOver = !isBogus && c.quotedOverchargePhp > 0;
            const flag = c.flags[0];
            return (
              <li key={i} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold text-slate-900">
                      Form {c.taxForm || '—'} · {c.taxablePeriod || '—'}
                    </p>
                    <p className="text-base text-slate-600">
                      Asked: {peso(input.allegedOpenCases[i].rdoQuotedPenaltyPhp)}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-base font-semibold ${
                      isBogus
                        ? 'bg-red-100 text-red-800'
                        : isOver || isUnknown
                        ? 'bg-gold-100 text-amber-900'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {isBogus
                      ? 'Ask to remove it'
                      : isUnknown
                      ? 'Ask for the computation'
                      : `Our estimate: ${peso(c.maxLawfulPenaltyPhp)}`}
                  </span>
                </div>
                {flag ? (
                  <>
                    <p className="flex gap-2 text-base font-semibold text-slate-900">
                      {isBogus ? (
                        <FileWarning className="h-5 w-5 shrink-0 text-red-700 mt-0.5" aria-hidden="true" />
                      ) : (
                        <AlertTriangle className="h-5 w-5 shrink-0 text-gold-600 mt-0.5" aria-hidden="true" />
                      )}
                      {PLAIN[flag.ruleId] ?? flag.title}
                    </p>
                    <p className="text-base leading-relaxed text-slate-700">{flag.explanation}</p>
                    <p className="text-base leading-relaxed text-slate-700">
                      <strong className="font-semibold text-slate-900">What to do: </strong>
                      {flag.recommendedAction}
                    </p>
                    <p className="text-sm text-slate-500">Legal basis: {c.flags.map((f) => f.legalBasis).join('; ')}</p>
                  </>
                ) : isUnknown ? (
                  <p className="flex gap-2 text-base text-slate-700">
                    <Info className="h-5 w-5 shrink-0 text-civic-700 mt-0.5" aria-hidden="true" />
                    This return had sales, so the amount depends on the tax due. Ask the BIR for a
                    written computation on BIR Form 0605.
                  </p>
                ) : (
                  <p className="flex gap-2 text-base text-slate-700">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700 mt-0.5" aria-hidden="true" />
                    This looks like a valid open case. The amount asked is in line with our estimate.
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </Section>

      <Section title="What to do next">
        <NextSteps
          steps={[
            'Bring your Certificate of Registration (Form 2303), your stamped copy of Form 1905, and any eBIRForms or eFPS confirmation emails.',
            'Show them to the Client Support Section and ask them to remove the open cases marked “Ask to remove it”.',
            'For valid cases, ask for an official BIR Form 0605 with the computed penalty. Pay only at an authorized bank or official e-payment channel, never in cash to a person.',
            <>
              If the BIR does not act within the legal deadline, use the{' '}
              <a href="#/delay" className="font-semibold text-civic-700 underline underline-offset-4">
                delay check
              </a>{' '}
              to write an ARTA complaint.
            </>,
          ]}
        />
      </Section>

      {r.overallFlags.length > 0 && (
        <Disclosure summary="Legal basis for the 3-day clearance">
          <p className="text-base text-slate-700">{r.overallFlags.map((f) => f.legalBasis).join('; ')}</p>
        </Disclosure>
      )}
    </>
  );
}

export const closureFlow = {
  id: 'closure',
  title: 'Closing your business',
  storageKey: 'bn_v2_closure',
  initial: {
    taxpayerTier: undefined,
    precedingYearGrossSalesPhp: '',
    assetsWithin8M: undefined,
    hasActivePendingLoa: undefined,
    caseCount: 1,
    allegedOpenCases: [],
  },
  example: {
    ...DEFAULT_CLOSURE_STATE,
    caseCount: DEFAULT_CLOSURE_STATE.allegedOpenCases.length,
  },
  normalize: (a) => {
    const caseCount = Math.min(12, Math.max(1, Math.round(Number(a.caseCount)) || 1));
    return { ...a, caseCount, allegedOpenCases: keepObjects(a.allegedOpenCases).slice(0, caseCount) };
  },
  steps,
  Result,
};
