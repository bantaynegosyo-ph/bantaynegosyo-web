import { useEffect, useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import { Wizard } from './components/Wizard.jsx';
import { Home } from './pages/Home.jsx';
import { Offices } from './pages/Offices.jsx';
import { closureFlow } from './flows/closure.jsx';
import { loaFlow } from './flows/loa.jsx';
import { bfpFlow } from './flows/bfp.jsx';
import { delayFlow } from './flows/delay.jsx';
import { usePersistentState } from './lib/usePersistentState.js';
import { getTodayIso } from './lib/engine.js';
import { clearDeviceData } from './lib/privacy.js';
import { MY_REPORTS_KEY } from './lib/reports-client.js';
import { normalizeAnswers } from './lib/steps.js';
import { hashFor, isUntouched, parseHash, resolveStep, resumeStep, RESULT } from './lib/routes.js';

const FLOWS = { closure: closureFlow, loa: loaFlow, bfp: bfpFlow, delay: delayFlow };
const FLOW_IDS = Object.keys(FLOWS);

// True when this device holds wait-time reports shared from it.
function hasSharedReports() {
  try {
    const saved = JSON.parse(localStorage.getItem(MY_REPORTS_KEY) || '[]');
    return Array.isArray(saved) && saved.length > 0;
  } catch {
    return false;
  }
}

const readRoute = () => parseHash(window.location.hash, FLOW_IDS);

function useHashRoute() {
  const [route, setRoute] = useState(readRoute);
  useEffect(() => {
    const onChange = () => setRoute(readRoute());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

const go = (path) => {
  window.location.hash = path;
};

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="h-9 w-9 shrink-0" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#0F4C81" />
      <path d="M16 6.5l8 3v6.2c0 4.8-3.3 8.6-8 9.8-4.7-1.2-8-5-8-9.8V9.5l8-3z" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      <path d="M12.4 15.8l2.6 2.6 4.8-5" fill="none" stroke="#D97706" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function App() {
  const route = useHashRoute();
  const mainRef = useRef(null);

  const [closure, setClosure] = usePersistentState(
    closureFlow.storageKey,
    closureFlow.initial,
    (saved) => normalizeAnswers(closureFlow.initial, saved, closureFlow.normalize)
  );
  const [loa, setLoa] = usePersistentState(
    loaFlow.storageKey,
    loaFlow.initial,
    (saved) => normalizeAnswers(loaFlow.initial, saved, loaFlow.normalize)
  );
  const [bfp, setBfp] = usePersistentState(
    bfpFlow.storageKey,
    bfpFlow.initial,
    (saved) => normalizeAnswers(bfpFlow.initial, saved, bfpFlow.normalize)
  );
  const [delay, setDelay] = usePersistentState(
    delayFlow.storageKey,
    delayFlow.initial,
    (saved) => normalizeAnswers(delayFlow.initial, saved, delayFlow.normalize)
  );
  const [lastStep, setLastStep] = usePersistentState('bn_v2_last_step', {}, (saved) =>
    saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}
  );

  const state = {
    closure: [closure, setClosure],
    loa: [loa, setLoa],
    bfp: [bfp, setBfp],
    delay: [delay, setDelay],
  };

  const flow = FLOWS[route.page];


  // Move focus to the page heading on every screen change so screen reader
  // users hear the new question first.
  useEffect(() => {
    if (!flow) {
      window.scrollTo({ top: 0 });
      mainRef.current?.querySelector('h1')?.focus({ preventScroll: true });
    }
  }, [route.page, flow]);

  const reset = (id) => state[id][1](FLOWS[id].initial);

  const inProgress = Object.values(FLOWS).filter((f) => !isUntouched(f.initial, state[f.id][0]));

  // Never jump past a question that still needs a valid answer (for example a
  // bookmarked result page after the answers were cleared).
  const flowSteps = flow ? flow.steps(state[flow.id][0], getTodayIso()) : [];
  const total = flowSteps.length;
  const stepIndex = flow ? resolveStep(flowSteps, state[flow.id][0], route.step) : undefined;
  const canonicalHash = hashFor(route.page, stepIndex, total);

  // Keep the address bar in step with the screen actually shown, replacing
  // malformed, unknown or stale routes instead of adding history entries.
  useEffect(() => {
    if (window.location.hash !== canonicalHash) {
      window.history.replaceState(null, '', canonicalHash);
    }
  }, [canonicalHash, route]);

  // Remember where each check was left, by question id, for "Continue where you left off".
  const resumeId = flow ? (stepIndex >= total ? RESULT : flowSteps[stepIndex].id) : null;
  useEffect(() => {
    if (flow) setLastStep((prev) => (prev[flow.id] === resumeId ? prev : { ...prev, [flow.id]: resumeId }));
  }, [flow, resumeId, setLastStep]);

  let content;
  if (flow) {
    const [answers, setAnswers] = state[flow.id];
    content = (
      <Wizard
        flow={flow}
        answers={answers}
        setAnswers={setAnswers}
        stepIndex={stepIndex}
        navigate={(i) => go(`/${flow.id}/${i >= total ? RESULT : i}`)}
        onExit={() => go('/')}
        onRestart={() => {
          reset(flow.id);
          go(`/${flow.id}/0`);
        }}
      />
    );
  } else if (route.page === 'offices') {
    content = <Offices />;
  } else {
    content = (
      <Home
        inProgress={inProgress}
        onStart={(id) => {
          reset(id);
          go(`/${id}/0`);
        }}
        onResume={(id) => {
          const steps = FLOWS[id].steps(state[id][0], getTodayIso());
          const i = resumeStep(steps, state[id][0], lastStep[id]);
          go(`/${id}/${i >= steps.length ? RESULT : i}`);
        }}
        onExample={(id) => {
          state[id][1](FLOWS[id].example);
          go(`/${id}/${RESULT}`);
        }}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <a
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          mainRef.current?.querySelector('h1')?.focus();
        }}
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:text-civic-700"
      >
        Skip to content
      </a>

      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-4 px-5 py-4">
          <a href="#/" className="flex min-h-11 items-center gap-3" aria-label="BantayNegosyo.ph home">
            <Logo />
            <span className="text-lg font-bold tracking-tight text-slate-900">
              BantayNegosyo<span className="text-civic-700">.ph</span>
            </span>
          </a>
          <span className="flex items-center gap-1.5 text-sm text-slate-600">
            <Lock className="h-4 w-4 text-civic-700" aria-hidden="true" />
            <span className="hidden sm:inline">Private: stays on your device</span>
            <span className="sm:hidden">Private</span>
          </span>
        </div>
      </header>

      <main ref={mainRef} id="main" className="mx-auto w-full max-w-2xl flex-1 px-5 py-8 sm:py-12">
        {content}
      </main>

      <footer className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-2xl space-y-2 px-5 py-8 text-base text-slate-600">
          <p>
            <strong className="font-semibold text-slate-800">BantayNegosyo.ph</strong> is a free,
            open-source civic tool for Philippine business owners.
          </p>
          <p className="text-sm">
            Based on RA 11032, RA 11976, RA 9514 and BIR issuances. This is self-help information,
            not legal advice. For your specific case, talk to an accountant or lawyer.
          </p>
          <button
            type="button"
            onClick={() => {
              // Reloading resets every in-memory answer, so nothing is
              // written back from state that was loaded before clearing.
              clearDeviceData();
              window.location.hash = '#/';
              window.location.reload();
            }}
            className="min-h-11 text-sm font-semibold text-civic-700 underline underline-offset-4 cursor-pointer"
          >
            Clear everything saved on this device
          </button>
          {hasSharedReports() && (
            <p className="text-sm">
              This does not delete wait-time reports you already shared. To delete one, use "Delete my
              report" on its card first, because clearing also removes the code that lets you do it.
            </p>
          )}
        </div>
      </footer>
    </div>
  );
}
