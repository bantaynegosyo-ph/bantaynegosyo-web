import { ArrowLeft, ExternalLink } from 'lucide-react';
import { LEGAL_MAXIMUM, OFFICE_DEADLINES } from '../lib/office-deadlines.js';
import { formatDate } from '../lib/format.js';

const AGENCY = { BIR: 'BIR', BFP: 'Fire station', LGU: 'City hall' };

function Source({ name, url, checkedOn }) {
  return (
    <p className="text-sm text-slate-500">
      Source:{' '}
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 font-semibold text-civic-700 underline underline-offset-4"
      >
        {name}
        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="sr-only">(opens in a new tab)</span>
      </a>
      {checkedOn && <> · checked {formatDate(checkedOn)}</>}
    </p>
  );
}

function Deadlines({ items }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {items.map((d) => (
        <div key={d.label} className="rounded-xl bg-slate-50 p-4">
          <dt className="text-sm text-slate-600">{d.label}</dt>
          <dd className="text-xl font-bold tabular-nums text-civic-700">{d.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Offices() {
  return (
    <div className="animate-step-in space-y-8">
      <a
        href="#/"
        className="inline-flex min-h-11 items-center gap-2 text-base font-semibold text-slate-600 hover:text-civic-700"
      >
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        Back
      </a>
      <div className="space-y-3">
        <h1
          tabIndex={-1}
          className="text-3xl font-bold leading-tight tracking-tight text-slate-900 focus:outline-none sm:text-4xl"
        >
          How long offices should take
        </h1>
        <p className="text-lg leading-relaxed text-slate-600">
          Every government office must publish a Citizen’s Charter that lists each service and its
          processing time. Here are the official times for a few common business services, with a
          link to each source. Your own office’s charter may differ, so ask for it or look for it on
          their website or posted at the office.
        </p>
      </div>

      <section className="space-y-4 rounded-2xl border-2 border-civic-100 bg-civic-50 p-5">
        <h2 className="text-lg font-semibold text-slate-900">{LEGAL_MAXIMUM.title}</h2>
        <Deadlines items={LEGAL_MAXIMUM.items} />
        <p className="text-base text-slate-700">{LEGAL_MAXIMUM.note}</p>
        <Source name={LEGAL_MAXIMUM.sourceName} url={LEGAL_MAXIMUM.sourceUrl} />
      </section>

      <ul className="space-y-4">
        {OFFICE_DEADLINES.map((o) => (
          <li key={o.id} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div>
              <p className="text-base font-semibold text-slate-500">{AGENCY[o.agency] ?? o.agency}</p>
              <h2 className="text-lg font-semibold leading-snug text-slate-900">{o.service}</h2>
              <p className="text-base text-slate-600">{o.office}</p>
            </div>
            <Deadlines items={o.deadlines} />
            {o.note && <p className="text-base text-slate-700">{o.note}</p>}
            <Source name={o.sourceName} url={o.sourceUrl} checkedOn={o.checkedOn} />
          </li>
        ))}
      </ul>

      <div className="space-y-2 rounded-2xl bg-slate-50 p-5">
        <h2 className="text-lg font-semibold text-slate-900">How long it really takes</h2>
        <p className="text-base text-slate-700">
          We don’t show real waiting times yet. We will add them for an office only after enough
          business owners have reported their own experience.
        </p>
      </div>

      <p className="text-base text-slate-600">
        Is your own application late?{' '}
        <a href="#/delay" className="font-semibold text-civic-700 underline underline-offset-4">
          Check your deadline
        </a>
        .
      </p>
    </div>
  );
}
