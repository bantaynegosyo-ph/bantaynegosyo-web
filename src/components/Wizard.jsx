import { useEffect, useId, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import {
  Button,
  ChoiceList,
  Counter,
  DateField,
  Disclosure,
  MultiChoice,
  NameList,
  NumberField,
  TextField,
} from './ui.jsx';
import { LeadForm } from './LeadForm.jsx';
import { getTodayIso } from '../lib/engine.js';
import { leadSummary } from '../lib/lead.js';
import { yesNo } from '../lib/format.js';
import { isEmpty, stepError } from '../lib/steps.js';

const YES_NO = [
  { value: true, label: 'Yes' },
  { value: false, label: 'No' },
];


function defaultSummary(step, value) {
  if (step.field === 'yesno') return yesNo(value);
  if (step.field === 'choice') return step.options.find((o) => o.value === value)?.label ?? '—';
  if (Array.isArray(value)) return value.length ? value.join(', ') : step.noneLabel || 'None';
  return isEmpty(value) ? 'Skipped' : String(value);
}

function Field({ step, value, onChange, inputId }) {
  const common = { id: inputId, value, onChange };
  switch (step.field) {
    case 'yesno':
      return (
        <ChoiceList
          label={step.title}
          value={value}
          onChange={onChange}
          options={YES_NO.map((o) => ({
            ...o,
            hint: o.value ? step.yesHint : step.noHint,
          }))}
        />
      );
    case 'choice':
      return <ChoiceList label={step.title} options={step.options} value={value} onChange={onChange} />;
    case 'multi':
      return (
        <MultiChoice
          label={step.title}
          options={step.options}
          value={value}
          onChange={onChange}
          noneLabel={step.noneLabel}
        />
      );
    case 'number':
      return (
        <NumberField
          {...common}
          prefix={step.prefix}
          suffix={step.suffix}
          placeholder={step.placeholder}
          min={step.min ?? 0}
        />
      );
    case 'date':
      return <DateField {...common} max={step.max} />;
    case 'counter':
      return <Counter {...common} min={step.min} max={step.max} unit={step.unit} />;
    case 'names':
      return <NameList {...common} placeholder={step.placeholder} addLabel={step.addLabel} />;
    default:
      return <TextField {...common} placeholder={step.placeholder} inputMode={step.inputMode} />;
  }
}

// Runs one flow: shows a single question at a time, then the result.
// Answers are saved on every change, so leaving and coming back keeps them.
export function Wizard({ flow, answers, setAnswers, stepIndex, navigate, onExit, onRestart }) {
  const steps = flow.steps(answers, getTodayIso());
  const atResult = stepIndex >= steps.length;
  const step = atResult ? null : steps[stepIndex];
  const headingRef = useRef(null);
  const [errorState, setErrorState] = useState({ step: -1, message: '' });
  // An error belongs to the question it was shown on.
  const error = errorState.step === stepIndex ? errorState.message : '';
  const setError = (message) => setErrorState({ step: stepIndex, message });
  const inputId = useId();
  const errorId = useId();
  const helpId = useId();

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [stepIndex, flow.id]);

  if (atResult) {
    const { Result } = flow;
    return (
      <div className="animate-step-in space-y-10" key="result">
        <Result
          answers={answers}
          today={getTodayIso()}
          headingRef={headingRef}
          editStep={(id) => {
            const i = steps.findIndex((s) => s.id === id);
            navigate(i >= 0 ? i : 0);
          }}
        />
        <LeadForm flowId={flow.id} flowTitle={flow.title} summary={leadSummary(flow.id, answers, getTodayIso())} />
        <Disclosure summary="Review or change your answers">
          <dl className="divide-y divide-slate-200">
            {steps.map((s, i) => (
              <div key={s.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:gap-4">
                <dt className="flex-1 text-base text-slate-600">
                  {s.section && <span className="block text-sm font-semibold text-slate-500">{s.section}</span>}
                  {s.title}
                </dt>
                <dd className="flex items-center justify-between gap-3 sm:justify-end">
                  <span className="text-base font-semibold text-slate-900">
                    {s.summary ? s.summary(answers) : defaultSummary(s, s.get(answers))}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate(i)}
                    className="min-h-11 rounded-lg px-3 text-base font-semibold text-civic-700 underline-offset-4 hover:underline cursor-pointer"
                  >
                    Change<span className="sr-only">: {s.title}</span>
                  </button>
                </dd>
              </div>
            ))}
          </dl>
        </Disclosure>
        <div className="flex flex-col gap-3 border-t border-slate-200 pt-8 sm:flex-row">
          <Button variant="secondary" onClick={onExit}>
            Check something else
          </Button>
          <Button variant="ghost" onClick={onRestart}>
            <RotateCcw className="h-5 w-5" aria-hidden="true" />
            Start this check over
          </Button>
        </div>
      </div>
    );
  }

  const value = step.get(answers);
  const progress = Math.round((stepIndex / steps.length) * 100);

  const submit = (e) => {
    e.preventDefault();
    const msg = stepError(step, answers);
    if (msg) {
      setError(msg);
      return;
    }
    navigate(stepIndex + 1);
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-8">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-x-4 text-base">
          <span className="font-semibold text-civic-700">{flow.title}</span>
          <span className="tabular-nums text-slate-500">
            Question {stepIndex + 1} of {steps.length}
          </span>
        </div>
        <div
          className="h-2 overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-label="Progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <div className="h-full rounded-full bg-gold-600 transition-all duration-300" style={{ width: `${Math.max(4, progress)}%` }} />
        </div>
      </div>

      <div key={step.id} className="animate-step-in space-y-6">
        <div className="space-y-3">
          {step.section && (
            <p className="text-base font-semibold uppercase tracking-wide text-gold-700">{step.section}</p>
          )}
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-3xl font-bold leading-tight tracking-tight text-slate-900 focus:outline-none sm:text-4xl"
          >
            {['text', 'number', 'date', 'names'].includes(step.field) ? (
              <label htmlFor={inputId}>{step.title}</label>
            ) : (
              step.title
            )}
          </h1>
          {step.help && (
            <p id={helpId} className="text-lg leading-relaxed text-slate-600">
              {step.help}
            </p>
          )}
        </div>

        <div aria-describedby={[step.help && helpId, error && errorId].filter(Boolean).join(' ') || undefined}>
          <Field
            step={step}
            value={value}
            inputId={inputId}
            onChange={(v) => {
              setError('');
              setAnswers(step.set(answers, v));
            }}
          />
        </div>

        {error && (
          <p id={errorId} role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-base font-medium text-red-800">
            {error}
          </p>
        )}
        {step.note && <div className="text-base text-slate-600">{step.note(answers)}</div>}
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <Button variant="ghost" onClick={() => (stepIndex === 0 ? onExit() : navigate(stepIndex - 1))}>
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          Back
        </Button>
        <Button type="submit" className="sm:min-w-48">
          {stepIndex === steps.length - 1 ? 'See my result' : step.required === false && isEmpty(value) ? 'Skip' : 'Continue'}
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </Button>
      </div>
    </form>
  );
}
