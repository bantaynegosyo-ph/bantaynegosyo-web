// A flow module exports one plain object that bundles its questions and its
// result screen, so this file is not a components-only module.
/* oxlint-disable react/only-export-components */
import { Building2, Flame, Landmark, Receipt, Clock } from 'lucide-react';
import {
  addWorkingDays,
  calculateWorkingDaysElapsed,
  DEFAULT_SLA_FILINGS,
  generateArtaComplaintText,
} from '../lib/engine.js';
import { formatDate } from '../lib/format.js';
import { Callout, Letter, NextSteps, Section } from '../components/ui.jsx';
import { ResultHeading } from './shared.jsx';
import { WaitReportCard } from '../components/WaitReport.jsx';
import { isUntouched } from '../lib/routes.js';

const DAYS_BY_COMPLEXITY = { SIMPLE: 3, COMPLEX: 7, HIGHLY_TECHNICAL: 20 };

function steps(a, today) {
  return [
    {
      id: 'agency',
      title: 'Which office is delaying your papers?',
      field: 'choice',
      options: [
        { value: 'LGU', label: 'City or municipal hall', hint: 'Business permit, sanitary permit, BPLO', icon: Landmark },
        { value: 'BIR', label: 'BIR', hint: 'Registration, tax clearance, closure', icon: Receipt },
        { value: 'BFP', label: 'Fire station (BFP)', hint: 'Fire safety inspection certificate', icon: Flame },
        { value: 'OTHER', label: 'Another government office', icon: Building2 },
      ],
      get: (x) => x.agency,
      set: (x, v) => ({ ...x, agency: v }),
    },
    {
      id: 'office',
      title: 'What is the name of the office or branch?',
      help: 'For example, “Las Piñas City Hall BPLO” or “BIR RDO 053B”.',
      field: 'text',
      placeholder: 'Office name',
      get: (x) => x.officeName,
      set: (x, v) => ({ ...x, officeName: v }),
    },
    {
      id: 'service',
      title: 'What did you apply for?',
      field: 'text',
      placeholder: 'e.g. Mayor’s permit renewal',
      get: (x) => x.transactionTitle,
      set: (x, v) => ({ ...x, transactionTitle: v }),
    },
    {
      id: 'complexity',
      title: 'What kind of request is it?',
      help: 'The law gives each office a fixed number of working days to act. If you are not sure, choose Simple.',
      field: 'choice',
      options: [
        { value: 'SIMPLE', label: 'Simple', hint: '3 working days. Most renewals, clearances and certificates.' },
        { value: 'COMPLEX', label: 'Complex', hint: '7 working days. Needs evaluation, such as a new permit.' },
        { value: 'HIGHLY_TECHNICAL', label: 'Highly technical', hint: '20 working days. Needs technical study or inspection.' },
      ],
      get: (x) => x.complexity,
      set: (x, v) => ({ ...x, complexity: v, statutoryDays: DAYS_BY_COMPLEXITY[v] }),
    },
    {
      id: 'date',
      title: 'When did you hand in your complete requirements?',
      help: 'Use the date on your receiving stamp or claim stub.',
      field: 'date',
      max: today,
      get: (x) => x.dateSubmitted,
      set: (x, v) => ({ ...x, dateSubmitted: v }),
      summary: (x) => formatDate(x.dateSubmitted),
    },
    {
      id: 'ref',
      title: 'What is the reference number on your receipt or claim stub?',
      help: 'Leave it blank if you did not get one.',
      field: 'text',
      required: false,
      placeholder: 'Reference number',
      get: (x) => x.receivingRef,
      set: (x, v) => ({ ...x, receivingRef: v }),
    },
    {
      id: 'officer',
      title: 'Who received your papers?',
      help: 'A name, window number or desk. Leave it blank if you do not know.',
      field: 'text',
      required: false,
      placeholder: 'e.g. Window 3',
      get: (x) => x.officerName,
      set: (x, v) => ({ ...x, officerName: v }),
    },
  ];
}

function Result({ answers, today, headingRef }) {
  const filing = {
    ...answers,
    receivingRef: answers.receivingRef || '[NONE ISSUED]',
    agency: answers.agency === 'OTHER' ? 'Government office' : answers.agency,
  };
  const elapsed = calculateWorkingDaysElapsed(filing.dateSubmitted, today);
  const limit = filing.statutoryDays;
  const deadline = addWorkingDays(filing.dateSubmitted, limit);
  const overdue = elapsed - limit;
  const late = overdue > 0;
  const left = Math.max(0, limit - elapsed);

  return (
    <>
      <ResultHeading
        headingRef={headingRef}
        eyebrow="Your result"
        tone={late ? 'bad' : 'good'}
        title={
          late
            ? `They are ${overdue} working ${overdue === 1 ? 'day' : 'days'} past the legal deadline`
            : left === 0
            ? 'Today is their last day to act'
            : `They still have ${left} working ${left === 1 ? 'day' : 'days'}`
        }
      >
        {late
          ? 'Under the Ease of Doing Business Act (RA 11032), you can report this to ARTA. Your complaint letter is ready below.'
          : `The legal deadline is ${formatDate(deadline)}. Come back after that date if nothing has happened.`}
      </ResultHeading>

      <div className="rounded-2xl border border-slate-200 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-base">
          <span className="font-semibold text-slate-900">
            {elapsed} working {elapsed === 1 ? 'day' : 'days'} so far · the law allows {limit}
          </span>
          <span className="text-slate-600">Deadline: {formatDate(deadline)}</span>
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
          <div
            className={`h-full rounded-full ${late ? 'bg-red-600' : 'bg-civic-700'}`}
            style={{ width: `${Math.min(100, Math.round((elapsed / limit) * 100))}%` }}
          />
        </div>
        <p className="mt-3 flex gap-2 text-sm text-slate-500">
          <Clock className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          Counted from {formatDate(filing.dateSubmitted)}, skipping weekends and Philippine holidays.
        </p>
      </div>

      {late ? (
        <>
          <Section title="Your ARTA complaint letter">
            <p className="text-base text-slate-600">
              Fill in your name and contact details where marked, sign it, and attach a photo of your
              receiving copy and a valid ID.
            </p>
            <Letter
              title="complaint letter"
              text={generateArtaComplaintText(filing, today)}
              filename={`ARTA_Complaint_${(answers.receivingRef || 'filing').replace(/[^\w-]+/g, '_')}.txt`}
            />
          </Section>
          <Section title="What to do next">
            <NextSteps
              steps={[
                'Ask the office in writing for the status of your application, and keep a copy.',
                'Send the complaint letter to ARTA through its website (arta.gov.ph) or email, or call the 8888 Citizens’ Complaint Hotline.',
                'Keep your receiving copy, claim stub and any messages from the office.',
              ]}
            />
          </Section>
        </>
      ) : (
        <Callout tone="info" title="If they ask for more documents">
          The office must tell you in writing, once, everything that is missing. The count restarts
          only after you hand in the complete requirements.
        </Callout>
      )}

      {/* The sample case is not a real filing, so it can't be reported. */}
      {filing.dateSubmitted && !isUntouched(example, answers) && (
        <WaitReportCard filing={filing} deadline={deadline} />
      )}
    </>
  );
}

const example = DEFAULT_SLA_FILINGS[0];

export const delayFlow = {
  id: 'delay',
  title: 'Checking a delayed permit',
  storageKey: 'bn_v2_delay',
  initial: {
    agency: undefined,
    officeName: '',
    transactionTitle: '',
    complexity: undefined,
    statutoryDays: 3,
    dateSubmitted: '',
    receivingRef: '',
    officerName: '',
  },
  example,
  // The deadline always follows the chosen request type.
  normalize: (a) => ({ ...a, statutoryDays: DAYS_BY_COMPLEXITY[a.complexity] ?? 3 }),
  steps,
  Result,
};
