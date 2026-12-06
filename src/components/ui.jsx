import { useId, useState } from 'react';
import { Check, ChevronDown, Copy, Download, Minus, Plus } from 'lucide-react';
import { copyText, downloadText } from '../lib/format.js';

const cx = (...parts) => parts.filter(Boolean).join(' ');

// ---------------------------------------------------------------------------
// Buttons
// ---------------------------------------------------------------------------

export function Button({ variant = 'primary', className, children, ...props }) {
  const styles = {
    primary:
      'bg-civic-700 text-white hover:bg-civic-800 active:bg-civic-900 shadow-sm disabled:bg-slate-300 disabled:text-slate-500 disabled:shadow-none',
    secondary:
      'bg-white text-civic-700 border-2 border-civic-200 hover:border-civic-700 hover:bg-civic-50',
    ghost: 'bg-transparent text-slate-600 hover:text-civic-700 hover:bg-slate-100',
    gold: 'bg-gold-600 text-white hover:bg-gold-700 shadow-sm',
  };
  return (
    <button
      type="button"
      className={cx(
        'inline-flex min-h-14 items-center justify-center gap-2 rounded-xl px-6 text-base font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed',
        styles[variant],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Answer inputs (one per question type)
// ---------------------------------------------------------------------------

// Large radio cards. Real radio inputs, so keyboards and screen readers work.
export function ChoiceList({ options, value, onChange, label }) {
  const name = useId();
  return (
    <fieldset className="space-y-3">
      <legend className="sr-only">{label}</legend>
      {options.map((opt) => {
        const selected = value === opt.value;
        const Icon = opt.icon;
        return (
          <label
            key={String(opt.value)}
            className={cx(
              'flex min-h-16 cursor-pointer items-center gap-4 rounded-2xl border-2 bg-white px-5 py-4 transition-colors',
              'has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold-600',
              selected
                ? 'border-civic-700 bg-civic-50'
                : 'border-slate-200 hover:border-civic-200 hover:bg-slate-50'
            )}
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={selected}
              onChange={() => onChange(opt.value)}
            />
            {Icon && (
              <span
                className={cx(
                  'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
                  selected ? 'bg-civic-700 text-white' : 'bg-slate-100 text-slate-600'
                )}
                aria-hidden="true"
              >
                <Icon className="h-5 w-5" />
              </span>
            )}
            <span className="flex-1">
              <span className="block text-lg font-semibold text-slate-900">{opt.label}</span>
              {opt.hint && <span className="mt-0.5 block text-base text-slate-600">{opt.hint}</span>}
            </span>
            <span
              aria-hidden="true"
              className={cx(
                'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2',
                selected ? 'border-civic-700 bg-civic-700 text-white' : 'border-slate-300'
              )}
            >
              {selected && <Check className="h-4 w-4" strokeWidth={3} />}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}

// Pick several. Checkbox cards laid out as a grid of large chips.
export function MultiChoice({ options, value = [], onChange, label, noneLabel }) {
  const toggle = (v) =>
    onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v].sort());
  return (
    <fieldset>
      <legend className="sr-only">{label}</legend>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {options.map((opt) => {
          const selected = value.includes(opt.value);
          return (
            <label
              key={String(opt.value)}
              className={cx(
                'flex min-h-16 cursor-pointer items-center justify-between gap-3 rounded-2xl border-2 px-5 py-3 text-lg font-semibold transition-colors',
                'has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold-600',
                selected
                  ? 'border-civic-700 bg-civic-50 text-civic-800'
                  : 'border-slate-200 bg-white text-slate-800 hover:border-civic-200'
              )}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={selected}
                onChange={() => toggle(opt.value)}
              />
              <span>{opt.label}</span>
              <span
                aria-hidden="true"
                className={cx(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2',
                  selected ? 'border-civic-700 bg-civic-700 text-white' : 'border-slate-300'
                )}
              >
                {selected && <Check className="h-4 w-4" strokeWidth={3} />}
              </span>
            </label>
          );
        })}
      </div>
      {noneLabel && (
        <button
          type="button"
          onClick={() => onChange([])}
          className={cx(
            'mt-3 min-h-14 w-full rounded-2xl border-2 px-5 text-left text-lg font-semibold transition-colors cursor-pointer',
            value.length === 0
              ? 'border-civic-700 bg-civic-50 text-civic-800'
              : 'border-slate-200 text-slate-700 hover:border-civic-200'
          )}
          aria-pressed={value.length === 0}
        >
          {noneLabel}
        </button>
      )}
    </fieldset>
  );
}

const inputBase =
  'block w-full min-h-16 rounded-2xl border-2 border-slate-300 bg-white px-5 text-xl text-slate-900 placeholder:text-slate-400 focus:border-civic-700 focus:outline-none focus:ring-4 focus:ring-civic-100';

export function TextField({ id, value, onChange, placeholder, autoComplete = 'off', inputMode }) {
  return (
    <input
      id={id}
      type="text"
      className={inputBase}
      value={value ?? ''}
      placeholder={placeholder}
      autoComplete={autoComplete}
      inputMode={inputMode}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function NumberField({ id, value, onChange, prefix, suffix, placeholder, min = 0 }) {
  return (
    <div className="relative">
      {prefix && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-xl font-semibold text-slate-500"
        >
          {prefix}
        </span>
      )}
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min={min}
        className={cx(inputBase, prefix && 'pl-11', suffix && 'pr-20', 'tabular-nums')}
        value={value ?? ''}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
      />
      {suffix && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 text-lg text-slate-500"
        >
          {suffix}
        </span>
      )}
    </div>
  );
}

export function DateField({ id, value, onChange, min, max }) {
  return (
    <input
      id={id}
      type="date"
      className={cx(inputBase, 'max-w-sm')}
      value={value ?? ''}
      min={min}
      max={max}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function Counter({ id, value, onChange, min = 1, max = 12, unit }) {
  const n = Number(value) || min;
  const set = (v) => onChange(Math.min(max, Math.max(min, v)));
  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        onClick={() => set(n - 1)}
        disabled={n <= min}
        aria-label="One less"
        className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-slate-300 text-civic-700 hover:border-civic-700 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
      >
        <Minus className="h-6 w-6" />
      </button>
      <output
        id={id}
        aria-live="polite"
        className="min-w-24 text-center text-4xl font-bold tabular-nums text-slate-900"
      >
        {n}
        {unit && <span className="block text-base font-medium text-slate-500">{unit(n)}</span>}
      </output>
      <button
        type="button"
        onClick={() => set(n + 1)}
        disabled={n >= max}
        aria-label="One more"
        className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-slate-300 text-civic-700 hover:border-civic-700 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
      >
        <Plus className="h-6 w-6" />
      </button>
    </div>
  );
}

// Names typed one at a time, shown as a removable list.
export function NameList({ id, value = [], onChange, placeholder, addLabel = 'Add name' }) {
  const [draft, setDraft] = useState('');
  const add = () => {
    const name = draft.trim();
    if (!name) return;
    if (!value.some((v) => v.toLowerCase() === name.toLowerCase())) onChange([...value, name]);
    setDraft('');
  };
  return (
    <div className="space-y-4">
      {value.length > 0 && (
        <ul className="space-y-2">
          {value.map((name) => (
            <li
              key={name}
              className="flex min-h-14 items-center justify-between gap-3 rounded-2xl border-2 border-slate-200 bg-slate-50 px-5"
            >
              <span className="text-lg font-semibold text-slate-900">{name}</span>
              <button
                type="button"
                onClick={() => onChange(value.filter((v) => v !== name))}
                className="min-h-11 rounded-lg px-3 text-base font-medium text-slate-600 hover:bg-white hover:text-red-700 cursor-pointer"
                aria-label={`Remove ${name}`}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          id={id}
          type="text"
          className={inputBase}
          value={draft}
          placeholder={placeholder}
          autoComplete="off"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              e.stopPropagation();
              add();
            }
          }}
        />
        <Button variant="secondary" onClick={add} className="shrink-0">
          <Plus className="h-5 w-5" aria-hidden="true" />
          {addLabel}
        </Button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Result building blocks
// ---------------------------------------------------------------------------

export function Callout({ tone = 'info', icon: Icon, title, children }) {
  const tones = {
    info: 'bg-civic-50 border-civic-100 text-civic-900',
    good: 'bg-emerald-50 border-emerald-200 text-emerald-950',
    warn: 'bg-gold-50 border-gold-100 text-amber-950',
    bad: 'bg-red-50 border-red-200 text-red-950',
  };
  const iconTones = {
    info: 'text-civic-700',
    good: 'text-emerald-700',
    warn: 'text-gold-600',
    bad: 'text-red-700',
  };
  return (
    <div className={cx('flex gap-4 rounded-2xl border p-5', tones[tone])}>
      {Icon && <Icon className={cx('mt-0.5 h-6 w-6 shrink-0', iconTones[tone])} aria-hidden="true" />}
      <div className="space-y-1">
        {title && <p className="text-lg font-semibold">{title}</p>}
        {children && <div className="text-base leading-relaxed">{children}</div>}
      </div>
    </div>
  );
}

export function Disclosure({ summary, children, defaultOpen = false }) {
  return (
    <details
      open={defaultOpen}
      className="group rounded-2xl border border-slate-200 bg-white [&_summary::-webkit-details-marker]:hidden"
    >
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 text-base font-semibold text-civic-700">
        {summary}
        <ChevronDown
          className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <div className="border-t border-slate-200 px-5 py-4">{children}</div>
    </details>
  );
}

export function NumberCompare({ leftLabel, left, rightLabel, right }) {
  return (
    <div className="grid grid-cols-2 overflow-hidden rounded-2xl border border-slate-200">
      <div className="bg-slate-50 p-5">
        <p className="text-sm font-medium text-slate-600">{leftLabel}</p>
        <p className="mt-1 text-2xl font-bold tabular-nums text-slate-500 line-through decoration-2 sm:text-3xl">
          {left}
        </p>
      </div>
      <div className="border-l border-slate-200 bg-white p-5">
        <p className="text-sm font-medium text-slate-600">{rightLabel}</p>
        <p className="mt-1 text-2xl font-bold tabular-nums text-civic-700 sm:text-3xl">{right}</p>
      </div>
    </div>
  );
}

export function NextSteps({ steps }) {
  return (
    <ol className="space-y-4">
      {steps.map((s, i) => (
        <li key={i} className="flex gap-4">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-civic-700 text-base font-bold text-white"
          >
            {i + 1}
          </span>
          <div className="pt-1 text-base leading-relaxed text-slate-800">{s}</div>
        </li>
      ))}
    </ol>
  );
}

export function Letter({ title, text, filename }) {
  const [status, setStatus] = useState('');
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          onClick={() =>
            copyText(text).then(
              () => setStatus('Copied. You can now paste it into a document or email.'),
              () => setStatus('Could not copy. Use Download instead.')
            )
          }
        >
          <Copy className="h-5 w-5" aria-hidden="true" />
          Copy the letter
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            downloadText(filename, text);
            setStatus(`Saved as ${filename}.`);
          }}
        >
          <Download className="h-5 w-5" aria-hidden="true" />
          Download
        </Button>
      </div>
      <p role="status" className="min-h-6 text-base text-emerald-800">
        {status}
      </p>
      <Disclosure summary={`Read the ${title}`}>
        <pre className="max-h-[28rem] overflow-auto whitespace-pre-wrap font-mono text-sm leading-relaxed text-slate-800">
          {text}
        </pre>
      </Disclosure>
    </div>
  );
}

export function Section({ title, children }) {
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold text-slate-900">{title}</h2>
      {children}
    </section>
  );
}
