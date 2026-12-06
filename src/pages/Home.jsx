import { ArrowRight, Clock, FileWarning, Flame, Lock, MapPin, Scale } from 'lucide-react';
import { WaitReportFollowUps } from '../components/WaitReport.jsx';
import { getTodayIso } from '../lib/engine.js';

const CHOICES = [
  {
    flow: 'closure',
    icon: FileWarning,
    label: 'I am closing my business and the BIR says I have unfiled returns',
    hint: 'Check which “open cases” may not apply to you and what to ask the BIR.',
  },
  {
    flow: 'loa',
    icon: Scale,
    label: 'I received a BIR audit letter',
    hint: 'Check if the Letter of Authority (LOA) is valid before you hand over your books.',
  },
  {
    flow: 'bfp',
    icon: Flame,
    label: 'The fire inspector wants me to buy equipment',
    hint: 'Compare the quoted prices with typical store prices and know your rights.',
  },
  {
    flow: 'delay',
    icon: Clock,
    label: 'My permit or papers are taking too long',
    hint: 'Count the legal working days and get a ready-to-send ARTA complaint.',
  },
];

export function Home({ inProgress, onStart, onResume, onExample }) {
  return (
    <div className="animate-step-in space-y-10">
      <div className="space-y-4">
        <p className="text-base font-semibold uppercase tracking-wide text-gold-700">Free help for business owners</p>
        <h1
          tabIndex={-1}
          className="text-3xl font-bold leading-tight tracking-tight text-slate-900 focus:outline-none sm:text-4xl"
        >
          What do you need help with today?
        </h1>
        <p className="text-lg leading-relaxed text-slate-600">
          Choose one. We will ask a few simple questions, one at a time, then tell you what the law
          says and what to do next.
        </p>
      </div>

      <WaitReportFollowUps today={getTodayIso()} />

      {inProgress.length > 0 && (
        <div className="space-y-3">
          {inProgress.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => onResume(f.id)}
              className="flex min-h-16 w-full items-center justify-between gap-4 rounded-2xl bg-gold-50 px-5 py-4 text-left ring-2 ring-gold-100 transition hover:ring-gold-600 cursor-pointer"
            >
              <span>
                <span className="block text-base font-semibold text-gold-700">Continue where you left off</span>
                <span className="block text-lg font-semibold text-slate-900">{f.title}</span>
              </span>
              <ArrowRight className="h-6 w-6 shrink-0 text-gold-700" aria-hidden="true" />
            </button>
          ))}
        </div>
      )}

      <ul className="space-y-3">
        {CHOICES.map(({ flow, icon: Icon, label, hint }) => (
          <li key={flow}>
            <button
              type="button"
              onClick={() => onStart(flow)}
              className="group flex w-full items-center gap-4 rounded-2xl border-2 border-slate-200 bg-white px-5 py-5 text-left transition-colors hover:border-civic-700 hover:bg-civic-50 cursor-pointer"
            >
              <span
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-civic-50 text-civic-700 group-hover:bg-civic-700 group-hover:text-white transition-colors"
                aria-hidden="true"
              >
                <Icon className="h-6 w-6" />
              </span>
              <span className="flex-1">
                <span className="block text-lg font-semibold leading-snug text-slate-900">{label}</span>
                <span className="mt-1 block text-base text-slate-600">{hint}</span>
              </span>
              <ArrowRight
                className="h-6 w-6 shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-civic-700"
                aria-hidden="true"
              />
            </button>
          </li>
        ))}
      </ul>

      <a
        href="#/offices"
        className="flex min-h-14 items-center gap-3 text-lg font-semibold text-civic-700 underline-offset-4 hover:underline"
      >
        <MapPin className="h-5 w-5" aria-hidden="true" />
        See how long government offices should take
      </a>

      <div className="space-y-4 rounded-2xl bg-slate-50 p-5">
        <p className="flex gap-3 text-base leading-relaxed text-slate-700">
          <Lock className="mt-1 h-5 w-5 shrink-0 text-civic-700" aria-hidden="true" />
          <span>
            <strong className="font-semibold text-slate-900">Your answers stay on this device.</strong>{' '}
            Nothing you type is sent to us or to any government office, unless you choose to ask our team
            for help or share an anonymous wait-time report. No sign-up needed.
          </span>
        </p>
        <div className="text-base text-slate-600">
          <p>Want to see how it works first? Try a sample case:</p>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
            {CHOICES.map(({ flow, label }) => (
              <button
                key={flow}
                type="button"
                onClick={() => onExample(flow)}
                className="min-h-11 font-semibold text-civic-700 underline underline-offset-4 hover:text-civic-900 cursor-pointer"
                aria-label={`Sample case: ${label}`}
              >
                {{ closure: 'Closing', loa: 'Audit letter', bfp: 'Fire quote', delay: 'Delayed permit' }[flow]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
