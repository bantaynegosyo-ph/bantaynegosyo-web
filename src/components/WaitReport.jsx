import { useId, useState } from 'react';
import { CheckCircle2, Users } from 'lucide-react';
import { Button, DateField, Disclosure } from './ui.jsx';
import { REPORT_PLACES, REPORT_SERVICES, officeLabel, serviceName } from '../lib/report-options.js';
import { checkAnswerDate, deleteReport, errorMessage, finishReport, startReport } from '../lib/reports-client.js';
import { formatDate } from '../lib/format.js';
import { addWorkingDays } from '../lib/engine.js';
import { usePersistentState } from '../lib/usePersistentState.js';
import { MY_REPORTS_KEY, normalizeMyReports, reportsToFollowUp } from '../lib/reports-client.js';

const useMyReports = () => usePersistentState(MY_REPORTS_KEY, [], normalizeMyReports);

const selectClass =
  'block min-h-14 w-full max-w-sm rounded-xl border-2 border-slate-300 bg-white px-4 text-lg text-slate-900 focus:border-civic-700 focus:outline-none focus:ring-4 focus:ring-civic-100';

export function ReportPrivacyNotice() {
  return (
    <Disclosure summary="What we collect and why">
      <div className="space-y-2 text-base text-slate-700">
        <p>
          <strong>What we keep:</strong> the type of office, the city, the service, the request type,
          the date you handed in complete requirements, and later, if you tell us, the release date
          or what happened. We do not ask for your name, phone, email, TIN, reference number or
          anything else you typed in this check. Those stay on this device.
        </p>
        <p>
          <strong>Why:</strong> to show other business owners how long offices really take, next to
          the official deadline. We publish only totals per office and service, and show a figure only
          once there are at least 10 finished reports, 3 of them confirmed. Totals use the last 12
          months of reports.
        </p>
        <p>
          <strong>Who sees it:</strong> the totals are public. We may share the same anonymous totals,
          never single reports, with the Anti-Red Tape Authority (ARTA). Raw reports can be seen only
          by the people who run the site and by our hosting provider, which stores the database.
        </p>
        <p>
          <strong>How long:</strong> each report is deleted 24 months after the date you last handed
          in requirements. To limit spam we keep a scrambled, daily-changing code made from your
          internet address, and delete it after 2 days. Our hosting provider may keep backup copies
          for its own backup period.
        </p>
        <p>
          <strong>On this device:</strong> the site keeps your report and a random code. Anyone with
          that code, which is only on this device, can update or delete the report. You can delete
          your report any time with the "Delete my report" button. Clearing your browser data removes
          only the copy on this device and stops the follow-up questions. It does not delete the
          report we already have.
        </p>
        <p>Processed under the Data Privacy Act of 2012 (RA 10173).</p>
      </div>
    </Disclosure>
  );
}

// Deletes a report on the server, then the copy on this device.
function DeleteReportButton({ report, onDeleted }) {
  const [state, setState] = useState('idle'); // idle | confirm | sending | error
  if (state === 'confirm' || state === 'sending') {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-base text-slate-900">Delete this report for good?</span>
        <Button
          variant="secondary"
          disabled={state === 'sending'}
          onClick={async () => {
            setState('sending');
            try {
              await deleteReport(report);
              onDeleted(report);
            } catch {
              setState('error');
            }
          }}
        >
          {state === 'sending' ? 'Deleting…' : 'Yes, delete it'}
        </Button>
        <Button variant="ghost" onClick={() => setState('idle')}>
          Keep it
        </Button>
      </div>
    );
  }
  return (
    <div className="space-y-1">
      <Button variant="ghost" onClick={() => setState('confirm')}>
        Delete my report
      </Button>
      {state === 'error' && (
        <p role="alert" className="text-base font-semibold text-red-700">
          {errorMessage()}
        </p>
      )}
    </div>
  );
}

// Opt-in card at the end of the delay check.
export function WaitReportCard({ filing, deadline }) {
  const uid = useId();
  const [myReports, setMyReports] = useMyReports();
  const agency = filing.agency;
  const services = REPORT_SERVICES[agency];
  const [place, setPlace] = useState('');
  const [service, setService] = useState('');
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState('');
  const [state, setState] = useState({ status: 'idle' });

  if (!services) return null; // "Another government office": not collected yet

  // A report this device already sent for the same office, service and date.
  const sameDay = myReports.filter((r) => r.agency === agency && r.submittedOn === filing.dateSubmitted);
  const already = place && service ? sameDay.find((r) => r.place === place && r.service === service) : null;
  if (already || state.status === 'done') {
    const r = already ?? state.report;
    return (
      <div className="flex gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
        <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" aria-hidden="true" />
        <div className="space-y-1 text-base text-emerald-950">
          <p className="text-lg font-semibold">Thank you for sharing</p>
          <p>
            Your anonymous report for {serviceName(r.agency, r.service).toLowerCase()} at{' '}
            {officeLabel(r.agency, r.place)} is counted. When you come back after{' '}
            {formatDate(r.deadline)}, we will ask if you got it.
          </p>
          {r.id && (
            <DeleteReportButton
              report={r}
              onDeleted={(gone) => {
                setMyReports((prev) => prev.filter((x) => x.id !== gone.id));
                setConsent(false);
                setState({ status: 'deleted' });
              }}
            />
          )}
        </div>
      </div>
    );
  }

  const ready = place && service && consent && state.status !== 'sending';

  const submit = async () => {
    setState({ status: 'sending' });
    try {
      const { id, token } = await startReport({
        agency,
        place,
        service,
        complexity: filing.complexity,
        submittedOn: filing.dateSubmitted,
        website,
      });
      const report = { id, token, agency, place, service, submittedOn: filing.dateSubmitted, days: filing.statutoryDays, deadline, status: 'waiting' };
      if (id) setMyReports((prev) => [...prev, report]);
      setState({ status: 'done', report });
    } catch (e) {
      setState({ status: 'error', message: errorMessage(e.code) });
    }
  };

  return (
    <section className="space-y-5 rounded-2xl border-2 border-gold-100 bg-gold-50 p-5" aria-labelledby={`${uid}-h`}>
      <div className="flex gap-3">
        <Users className="mt-1 h-6 w-6 shrink-0 text-gold-700" aria-hidden="true" />
        <div className="space-y-1">
          <h2 id={`${uid}-h`} className="text-lg font-semibold text-slate-900">
            Help other business owners
          </h2>
          <p className="text-base text-slate-700">
            Share how long this takes, anonymously. We count reports for each office and publish how
            long it really takes once enough people have shared.
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor={`${uid}-place`} className="block text-base font-semibold text-slate-900">
          Which city is the office in?
        </label>
        <select id={`${uid}-place`} className={selectClass} value={place} onChange={(e) => setPlace(e.target.value)}>
          <option value="">Choose a city</option>
          {REPORT_PLACES.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <p className="text-sm text-slate-600">We are collecting reports in Metro Manila first.</p>
      </div>

      <div className="space-y-2">
        <label htmlFor={`${uid}-service`} className="block text-base font-semibold text-slate-900">
          Which service is it?
        </label>
        <select
          id={`${uid}-service`}
          className={selectClass}
          value={service}
          onChange={(e) => setService(e.target.value)}
        >
          <option value="">Choose a service</option>
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {/* Honeypot: hidden from people, filled in by some bots. */}
      <div aria-hidden="true" className="hidden">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </label>
      </div>

      {sameDay.length > 0 && !already && (
        <p className="text-base text-slate-700">
          You already shared a report for requirements handed in on {formatDate(filing.dateSubmitted)}.
          Share another only if this is a separate request.
        </p>
      )}

      <p className="text-base text-slate-700">
        We will send only: the office type and city, the service, the request type, and the date you
        handed in your requirements ({formatDate(filing.dateSubmitted)}). Your name, reference number
        and other answers stay on this device.
      </p>

      <ReportPrivacyNotice />

      <label className="flex min-h-11 cursor-pointer items-start gap-3 text-base text-slate-900">
        <input
          type="checkbox"
          className="mt-1 h-5 w-5 shrink-0 accent-civic-700"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
        />
        <span>I agree to share this anonymous report for the purpose above.</span>
      </label>

      {state.status === 'error' && (
        <p role="alert" className="text-base font-semibold text-red-700">
          {state.message}
        </p>
      )}
      {state.status === 'deleted' && (
        <p role="status" className="text-base font-semibold text-slate-900">
          Your report was deleted.
        </p>
      )}

      <Button onClick={submit} disabled={!ready}>
        {state.status === 'sending' ? 'Sending…' : 'Share anonymously'}
      </Button>
    </section>
  );
}

// All due follow-ups, for the home page.
export function WaitReportFollowUps({ today }) {
  const [myReports, setMyReports] = useMyReports();
  const due = reportsToFollowUp(myReports, today);
  if (!due.length) return null;
  return (
    <div className="space-y-3">
      {due.map((r) => (
        <WaitReportFollowUp
          key={r.id}
          report={r}
          today={today}
          onUpdate={(next) => setMyReports((prev) => prev.map((x) => (x.id === next.id ? next : x)))}
          onDelete={(gone) => setMyReports((prev) => prev.filter((x) => x.id !== gone.id))}
        />
      ))}
    </div>
  );
}

// "Did you get it?" prompt on the home page, for reports past their deadline.
function WaitReportFollowUp({ report, today, onUpdate, onDelete }) {
  const uid = useId();
  const [mode, setMode] = useState(null); // 'released' | 'more_docs'
  const [date, setDate] = useState('');
  const [state, setState] = useState({ status: 'idle' });
  const office = officeLabel(report.agency, report.place);
  const service = serviceName(report.agency, report.service).toLowerCase();
  const dateError = date ? checkAnswerDate(date, report.submittedOn, today) : null;

  const send = async (answer, local) => {
    setState({ status: 'sending' });
    try {
      await finishReport(report, answer);
      onUpdate({ ...report, ...local, askedOn: today });
    } catch (e) {
      setState({ status: 'error', message: errorMessage(e.code) });
    }
  };

  return (
    <section className="space-y-4 rounded-2xl border-2 border-civic-100 bg-civic-50 p-5" aria-labelledby={`${uid}-h`}>
      <div className="space-y-1">
        <p className="text-base font-semibold text-civic-700">Your anonymous report</p>
        <h2 id={`${uid}-h`} className="text-lg font-semibold text-slate-900">
          Did you get your {service} from {office}?
        </h2>
        <p className="text-base text-slate-600">You handed in your requirements on {formatDate(report.submittedOn)}.</p>
      </div>

      {mode ? (
        <div className="space-y-3">
          <label htmlFor={`${uid}-date`} className="block text-base font-semibold text-slate-900">
            {mode === 'released' ? 'What date did you get it?' : 'What date did you hand in the extra documents?'}
          </label>
          <DateField id={`${uid}-date`} value={date} onChange={setDate} min={report.submittedOn} max={today} />
          {dateError && (
            <p role="alert" className="text-base font-semibold text-red-700">
              {errorMessage(dateError)}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <Button
              disabled={!date || Boolean(dateError) || state.status === 'sending'}
              onClick={() =>
                mode === 'released'
                  ? send({ outcome: 'released', releasedOn: date }, { status: 'released', releasedOn: date })
                  : send({ outcome: 'more_docs', newSubmittedOn: date }, { submittedOn: date, deadline: addWorkingDays(date, report.days || 3) })
              }
            >
              Send
            </Button>
            <Button variant="ghost" onClick={() => setMode(null)}>
              Back
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Button onClick={() => setMode('released')}>Yes, I got it</Button>
          <Button variant="secondary" onClick={() => send({ outcome: 'still_waiting' }, {})}>
            Still waiting
          </Button>
          <Button variant="secondary" onClick={() => setMode('more_docs')}>
            They asked for more documents
          </Button>
          <Button
            variant="ghost"
            onClick={() => send({ outcome: 'denied' }, { status: 'denied' })}
          >
            It was denied, or I gave up
          </Button>
        </div>
      )}

      <DeleteReportButton report={report} onDeleted={onDelete} />

      {state.status === 'error' && (
        <p role="alert" className="text-base font-semibold text-red-700">
          {state.message}
        </p>
      )}
    </section>
  );
}
