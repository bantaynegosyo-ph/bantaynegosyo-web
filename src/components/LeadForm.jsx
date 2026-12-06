import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDown, CheckCircle2, MessageCircleQuestion, ShieldCheck, X } from 'lucide-react';
import { Button, Disclosure } from './ui.jsx';
import { usePersistentState } from '../lib/usePersistentState.js';
import {
  BLANK_CONTACT,
  MAX_LENGTH,
  caseKey,
  CONTACT_KEY,
  contactViaFor,
  DEVICE_RETENTION_DAYS,
  LEAD_FORM_NAME,
  leadBody,
  leadErrors,
  normalizeMobile,
  PRIVACY,
  readSavedContact,
  readSentMarks,
  SENT_KEY,
  SERVER_RETENTION_DAYS,
} from '../lib/lead.js';

const CONTACT_VIA = [
  { value: 'call', label: 'Call', reach: 'call you' },
  { value: 'sms', label: 'Text', reach: 'text you' },
  { value: 'viber', label: 'Viber', reach: 'message you on Viber' },
  { value: 'email', label: 'Email', reach: 'email you' },
];

const inputClass =
  'block w-full min-h-14 rounded-xl border-2 border-slate-300 bg-white px-4 text-lg text-slate-900 placeholder:text-slate-400 focus:border-civic-700 focus:outline-none';

function Labeled({ label, hint, error, children, id }) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-base font-semibold text-slate-900">
        {label}
        {hint && <span className="ml-1 font-normal text-slate-500">{hint}</span>}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-base font-medium text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}

// "Get help with this" card on every result screen. The case details are
// prefilled from the check's answers and stay fully editable. Nothing is sent
// until the person ticks the consent box and presses Send.
// A bar pinned to the bottom of the screen while the form is still further
// down the page, so the offer is in view from the first line of the result.
function StickyPrompt({ targetRef }) {
  const [below, setBelow] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const el = targetRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(([entry]) =>
      setBelow(!entry.isIntersecting && entry.boundingClientRect.top > 0)
    );
    io.observe(el);
    return () => io.disconnect();
  }, [targetRef]);

  if (!below || dismissed) return null;
  // Portalled to <body>: the result screen's entrance animation uses a
  // transform, which would otherwise pin this bar to the result instead of the screen.
  return createPortal(
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gold-600 bg-white/95 shadow-[0_-4px_16px_rgba(15,23,42,0.08)] backdrop-blur">
      <div className="mx-auto flex max-w-2xl items-center gap-3 px-5 py-3">
        <p className="hidden flex-1 text-base font-semibold text-slate-900 sm:block">Want help with this case?</p>
        <Button
          variant="gold"
          className="flex-1 sm:flex-none"
          onClick={() => {
            const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
            targetRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
            targetRef.current?.querySelector('input:not([type=hidden])')?.focus({ preventScroll: true });
          }}
        >
          Get help with this
          <ArrowDown className="h-5 w-5" aria-hidden="true" />
        </Button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
        >
          <X className="h-5 w-5" aria-hidden="true" />
          <span className="sr-only">Hide this offer</span>
        </button>
      </div>
    </div>,
    document.body
  );
}

function readStorage(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage blocked (private mode): nothing is kept, which is fine.
  }
}

export function LeadForm({ flowId, flowTitle, summary }) {
  const anchorRef = useRef(null);
  // Contact details are kept in memory only. They are written to this device
  // only if the person ticks "Remember", and only when the request is sent.
  const [saved, setSaved] = useState(() => readSavedContact(readStorage(CONTACT_KEY)));
  const [contact, setContact] = useState(() => saved ?? BLANK_CONTACT);
  const [remember, setRemember] = useState(() => !!saved);
  const [sent, setSent] = usePersistentState(SENT_KEY, {}, (v) => readSentMarks(v));
  const [consentAt, setConsentAt] = useState('');
  // null means "not edited yet", so the text keeps following the latest answers.
  const [edited, setEdited] = useState(null);
  const [consent, setConsent] = useState(false);
  const [botField, setBotField] = useState('');
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | sending | failed
  const id = useId();
  const statusRef = useRef(null);
  const details = edited ?? summary.details;

  // A request counts as sent for these answers only: after the case changes
  // (new answers or a restarted check) the form comes back.
  const isSent = sent[flowId]?.caseKey === caseKey(summary.details);
  const [justSent, setJustSent] = useState(false);

  // Move focus to the thank-you note right after sending, not on later visits.
  useEffect(() => {
    if (justSent && isSent) statusRef.current?.focus();
  }, [justSent, isSent]);

  const set = (key) => (e) => {
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setContact((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const sendingRef = useRef(false);
  const failedRef = useRef(null);

  // The button was disabled while sending, so focus moves to the failure message.
  useEffect(() => {
    if (status === 'failed') failedRef.current?.focus();
  }, [status]);

  const submit = async (e) => {
    e.preventDefault();
    // Guards a double tap that lands before the button re-renders as disabled.
    if (sendingRef.current) return;
    const lead = { ...contact, details, consent, consentAt, botField };
    const found = leadErrors(lead);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      // The error summary (role=alert) announces every problem; focus goes
      // to the first field that needs fixing.
      document.getElementById(`${id}-${first}`)?.focus();
      return;
    }
    sendingRef.current = true;
    setStatus('sending');
    try {
      const res = await fetch('/__forms.html', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: leadBody(lead, { check: flowTitle, outcome: summary.outcome, page: window.location.hash }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const contactVia = contactViaFor(lead);
      setContact((prev) => ({ ...prev, contactVia }));
      if (remember) {
        const next = { ...contact, mobile: normalizeMobile(contact.mobile), contactVia, savedAt: new Date().toISOString() };
        writeStorage(CONTACT_KEY, next);
        setSaved(readSavedContact(next));
      } else {
        writeStorage(CONTACT_KEY, null);
        setSaved(null);
      }
      setSent((prev) => ({
        ...prev,
        [flowId]: { at: new Date().toISOString(), caseKey: caseKey(summary.details), contactVia },
      }));
      setJustSent(true);
      setStatus('idle');
    } catch {
      setStatus('failed');
    } finally {
      sendingRef.current = false;
    }
  };

  if (isSent) {
    return (
      <section ref={anchorRef} id="get-help" className="scroll-mt-6">
        <div
          ref={statusRef}
          tabIndex={-1}
          role="status"
          className="flex gap-4 rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-6 focus:outline-none"
        >
          <CheckCircle2 className="mt-0.5 h-7 w-7 shrink-0 text-emerald-700" aria-hidden="true" />
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-emerald-950">Thank you, we got your request</h2>
            <p className="text-base leading-relaxed text-emerald-950">
              We will {CONTACT_VIA.find((c) => c.value === sent[flowId].contactVia)?.reach ?? 'contact you'} soon. Keep your papers ready.
            </p>
            <button
              type="button"
              onClick={() => setSent((prev) => ({ ...prev, [flowId]: undefined }))}
              className="min-h-11 text-base font-semibold text-civic-700 underline underline-offset-4 cursor-pointer"
            >
              Send another request
            </button>
          </div>
        </div>
      </section>
    );
  }

  const describedBy = (key) => (errors[key] ? `${id}-${key}-error` : undefined);

  return (
    <>
    <StickyPrompt targetRef={anchorRef} />
    <section
      ref={anchorRef}
      id="get-help"
      aria-labelledby={`${id}-title`}
      className="scroll-mt-6 rounded-3xl border-2 border-gold-600 bg-gold-50 p-5 sm:p-8"
    >
      <form
        onSubmit={submit}
        noValidate
        name={LEAD_FORM_NAME}
        aria-busy={status === 'sending'}
        className="space-y-6"
      >
        <input type="hidden" name="form-name" value={LEAD_FORM_NAME} />
        <div className="space-y-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-600 text-white" aria-hidden="true">
            <MessageCircleQuestion className="h-6 w-6" />
          </span>
          <h2 id={`${id}-title`} className="text-2xl font-bold leading-tight text-slate-900 sm:text-3xl">
            Get help with this case
          </h2>
          <p className="text-lg leading-relaxed text-slate-700">
            Leave your number and our team will get back to you about your next steps. We already
            wrote down your case from your answers, so you only add how to reach you.
          </p>
        </div>

        <Labeled id={`${id}-name`} label="Your name" error={errors.name}>
          <input
            id={`${id}-name`}
            name="name"
            maxLength={MAX_LENGTH.name}
            autoComplete="name"
            value={contact.name}
            onChange={set('name')}
            aria-invalid={!!errors.name}
            aria-describedby={describedBy('name')}
            className={inputClass}
          />
        </Labeled>

        <div className="grid gap-6 sm:grid-cols-2">
          <Labeled id={`${id}-mobile`} label="Mobile number" error={errors.mobile}>
            <input
              id={`${id}-mobile`}
              name="mobile"
              maxLength={MAX_LENGTH.mobile}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="0917 123 4567"
              value={contact.mobile}
              onChange={set('mobile')}
              onBlur={() => setContact((prev) => ({ ...prev, mobile: normalizeMobile(prev.mobile) }))}
              aria-invalid={!!errors.mobile}
              aria-describedby={describedBy('mobile')}
              className={inputClass}
            />
          </Labeled>
          <Labeled id={`${id}-email`} label="Email" hint="(optional)" error={errors.email}>
            <input
              id={`${id}-email`}
              name="email"
              maxLength={MAX_LENGTH.email}
              type="email"
              autoComplete="email"
              value={contact.email}
              onChange={set('email')}
              aria-invalid={!!errors.email}
              aria-describedby={describedBy('email')}
              className={inputClass}
            />
          </Labeled>
        </div>

        <fieldset className="space-y-2">
          <legend className="text-base font-semibold text-slate-900">Best way to reach you</legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {CONTACT_VIA.map((opt) => (
              <label
                key={opt.value}
                className={`flex min-h-14 cursor-pointer items-center justify-center rounded-xl border-2 px-3 text-base font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold-600 ${
                  contact.contactVia === opt.value
                    ? 'border-civic-700 bg-civic-50 text-civic-800'
                    : 'border-slate-300 bg-white text-slate-700'
                }`}
              >
                <input
                  type="radio"
                  name="contactVia"
                  value={opt.value}
                  checked={contact.contactVia === opt.value}
                  onChange={(e) => {
                    setErrors((prev) => ({ ...prev, mobile: undefined, email: undefined }));
                    setContact((prev) => ({ ...prev, contactVia: e.target.value }));
                  }}
                  className="sr-only"
                />
                {opt.label}
              </label>
            ))}
          </div>
        </fieldset>

        <Labeled id={`${id}-city`} label="City or municipality" hint="(optional)" error={errors.city}>
          <input
            id={`${id}-city`}
            name="city"
            maxLength={MAX_LENGTH.city}
            autoComplete="address-level2"
            value={contact.city}
            onChange={set('city')}
            className={inputClass}
          />
        </Labeled>

        <Labeled id={`${id}-details`} label="About your case" hint="(filled in from your answers, edit freely)" error={errors.details}>
          <textarea
            id={`${id}-details`}
            name="details"
            maxLength={MAX_LENGTH.details}
            rows={7}
            value={details}
            onChange={(e) => {
              setErrors((prev) => ({ ...prev, details: undefined }));
              setEdited(e.target.value);
            }}
            aria-invalid={!!errors.details}
            aria-describedby={describedBy('details')}
            className={`${inputClass} py-3 leading-relaxed`}
          />
        </Labeled>

        {/* Honeypot: hidden from people, bots fill it in and are dropped by Netlify. */}
        <p className="hidden" aria-hidden="true">
          <label>
            Leave this empty: <input name="bot-field" tabIndex={-1} value={botField} onChange={(e) => setBotField(e.target.value)} />
          </label>
        </p>

        <div className="space-y-2">
          <label className="flex cursor-pointer gap-3 rounded-xl bg-white p-4 text-base leading-relaxed text-slate-800">
            <input
              id={`${id}-consent`}
              type="checkbox"
              name="consent"
              checked={consent}
              onChange={(e) => {
                setConsent(e.target.checked);
                setConsentAt(e.target.checked ? new Date().toISOString() : '');
                setErrors((prev) => ({ ...prev, consent: undefined }));
              }}
              aria-invalid={!!errors.consent}
              aria-describedby={[`${id}-privacy-short`, describedBy('consent')].filter(Boolean).join(' ')}
              className="mt-1 h-6 w-6 shrink-0 accent-civic-700"
            />
            <span>
              I agree that {PRIVACY.controller} may keep the details above and contact me about this
              case, as described in the privacy notice below.
            </span>
          </label>
          <p id={`${id}-privacy-short`} className="px-1 text-sm leading-relaxed text-slate-600">
            We use these details only to contact you about this case. They are stored with our host
            Netlify in the US and deleted after {SERVER_RETENTION_DAYS} days, or sooner if you ask at{' '}
            {PRIVACY.email}.
          </p>
          {errors.consent && (
            <p id={`${id}-consent-error`} className="text-base font-medium text-red-800">
              {errors.consent}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label className="flex cursor-pointer gap-3 p-1 text-base leading-relaxed text-slate-700">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="mt-1 h-6 w-6 shrink-0 accent-civic-700"
            />
            <span>
              Remember my contact details on this device for {DEVICE_RETENTION_DAYS} days, so I do not
              retype them. Leave this off on a shared phone or computer.
            </span>
          </label>
          {saved && (
            <button
              type="button"
              onClick={() => {
                writeStorage(CONTACT_KEY, null);
                writeStorage(SENT_KEY, null);
                setSaved(null);
                setRemember(false);
                setContact(BLANK_CONTACT);
                setSent({});
              }}
              className="min-h-11 px-1 text-base font-semibold text-civic-700 underline underline-offset-4 cursor-pointer"
            >
              Forget my saved contact details
            </button>
          )}
        </div>

        <div id={`${id}-privacy`}>
          <Disclosure summary="Privacy notice (Data Privacy Act of 2012)">
            <div className="space-y-3 text-base leading-relaxed text-slate-700">
              <p>
                <strong className="text-slate-900">Who is responsible:</strong> {PRIVACY.controller}, which
                runs BantayNegosyo.ph. Privacy questions and requests: {PRIVACY.email}.
              </p>
              <p>
                <strong className="text-slate-900">What we collect:</strong> only what you send in this
                form: your name, mobile number, email, how to reach you, city, the case details text, which
                check you used and its result, and when you ticked the consent box. Anything you type into
                the case details box is sent too, so leave out what you do not want to share.
              </p>
              <p>
                <strong className="text-slate-900">Why:</strong> to contact you about this case and offer
                help with it. We do not sell your details or use them for unrelated advertising.
              </p>
              <p>
                <strong className="text-slate-900">Who sees it:</strong> our team, and Netlify, Inc., a US
                company that hosts this site and stores form submissions for us as our service provider,
                so your details are stored outside the Philippines.
              </p>
              <p>
                <strong className="text-slate-900">How long:</strong> submissions are deleted automatically
                {' '}{SERVER_RETENTION_DAYS} days after you send them, or sooner if you ask.
              </p>
              <p>
                <strong className="text-slate-900">On this device:</strong> your answers to the checks are
                saved only in this browser so you can continue later, and are not sent unless you include
                them above. Your contact details are saved here only if you tick “Remember”, for{' '}
                {DEVICE_RETENTION_DAYS} days. A note that you sent a request (without its content) is kept
                for {DEVICE_RETENTION_DAYS} days. You can erase all of it with “Clear everything saved on
                this device” at the bottom of the page.
              </p>
              <p>
                <strong className="text-slate-900">Your rights:</strong> under Republic Act No. 10173 you may
                ask to see, correct or delete your details, or withdraw this consent at any time, by writing
                to {PRIVACY.email}. You may also complain to the National Privacy Commission
                (privacy.gov.ph).
              </p>
              <p>Sending this form is optional. Your free result above does not depend on it.</p>
            </div>
          </Disclosure>
        </div>

        {Object.values(errors).some(Boolean) && (
          <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-base text-red-800">
            <p className="font-semibold">Please fix {Object.values(errors).filter(Boolean).length === 1 ? 'this' : 'these'} before sending:</p>
            <ul className="mt-1 list-disc pl-5">
              {Object.entries(errors)
                .filter(([, msg]) => msg)
                .map(([key, msg]) => (
                  <li key={key}>
                    <a href={`#${id}-${key}`} className="underline underline-offset-2" onClick={(e) => {
                      e.preventDefault();
                      document.getElementById(`${id}-${key}`)?.focus();
                    }}>
                      {msg}
                    </a>
                  </li>
                ))}
            </ul>
          </div>
        )}

        {status === 'failed' && (
          <p ref={failedRef} tabIndex={-1} role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-base font-medium text-red-800">
            We could not send your request. Please check your connection and try again.
          </p>
        )}

        <Button type="submit" variant="gold" className="w-full text-lg" disabled={status === 'sending'}>
          {status === 'sending' ? 'Sending…' : 'Send my request'}
        </Button>
        <p className="flex items-center justify-center gap-2 text-sm text-slate-600">
          <ShieldCheck className="h-4 w-4 text-civic-700" aria-hidden="true" />
          Takes 30 seconds. Your result above stays free either way.
        </p>
      </form>
    </section>
    </>
  );
}
