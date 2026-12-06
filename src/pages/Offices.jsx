import { ArrowLeft } from 'lucide-react';
import { INITIAL_HEATMAP_OFFICES } from '../lib/engine.js';

const AGENCY = { BIR: 'BIR', BFP: 'Fire station', LGU: 'City hall' };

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
          How long offices usually take
        </h1>
        <p className="text-lg leading-relaxed text-slate-600">
          Typical waiting times reported by business owners, compared with the deadline in the law.
          These are sample figures to help you plan.
        </p>
      </div>

      <ul className="space-y-4">
        {INITIAL_HEATMAP_OFFICES.map((o) => {
          const late = o.median_actual_days > o.statutory_sla_days;
          return (
            <li key={o.office_id} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
              <div>
                <p className="text-base font-semibold text-slate-500">{AGENCY[o.agency] ?? o.agency}</p>
                <h2 className="text-lg font-semibold leading-snug text-slate-900">{o.office_name}</h2>
              </div>
              <dl className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 p-4">
                  <dt className="text-sm text-slate-600">Usually takes</dt>
                  <dd className={`text-2xl font-bold tabular-nums ${late ? 'text-red-700' : 'text-slate-900'}`}>
                    {o.median_actual_days} days
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <dt className="text-sm text-slate-600">The law says</dt>
                  <dd className="text-2xl font-bold tabular-nums text-civic-700">{o.statutory_sla_days} days</dd>
                </div>
              </dl>
              <p className="text-base text-slate-700">
                <strong className="font-semibold">Most common problem:</strong> {o.top_flags[0]?.label}
                <span className="text-slate-500"> · {o.sample_size} reports</span>
              </p>
            </li>
          );
        })}
      </ul>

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
