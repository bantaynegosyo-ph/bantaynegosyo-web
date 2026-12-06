import { CheckCircle2, ShieldAlert, Info } from 'lucide-react';

const TONES = {
  good: { icon: CheckCircle2, ring: 'bg-emerald-100 text-emerald-700' },
  bad: { icon: ShieldAlert, ring: 'bg-red-100 text-red-700' },
  warn: { icon: Info, ring: 'bg-gold-100 text-gold-700' },
  info: { icon: Info, ring: 'bg-civic-100 text-civic-700' },
};

export function ResultHeading({ headingRef, eyebrow, title, tone = 'info', children }) {
  const { icon: Icon, ring } = TONES[tone];
  return (
    <div className="space-y-4">
      <span className={`flex h-14 w-14 items-center justify-center rounded-2xl ${ring}`} aria-hidden="true">
        <Icon className="h-7 w-7" />
      </span>
      {eyebrow && <p className="text-base font-semibold uppercase tracking-wide text-gold-700">{eyebrow}</p>}
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="text-3xl font-bold leading-tight tracking-tight text-slate-900 focus:outline-none sm:text-4xl"
      >
        {title}
      </h1>
      {children && <p className="text-lg leading-relaxed text-slate-600">{children}</p>}
    </div>
  );
}
