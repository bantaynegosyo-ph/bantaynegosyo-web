// Hash routes: #/ (home), #/offices, #/<flow>/<question number>, #/<flow>/result.
// Anything else is read as the nearest valid route, and App rewrites the
// address bar to match, so a malformed or stale link never sticks.
import { firstUnanswered } from './steps.js';

export const RESULT = 'result';

export function parseHash(hash, flowIds) {
  const [page = '', step] = String(hash || '')
    .replace(/^#\/?/, '')
    .split('/');
  if (flowIds.includes(page)) {
    if (step === RESULT) return { page, step: RESULT };
    return { page, step: /^\d+$/.test(step ?? '') ? Number(step) : 0 };
  }
  if (page === 'offices') return { page };
  return { page: '' };
}

// The question to show for a requested step: never past the first question
// that still needs a valid answer, and never past the result.
export function resolveStep(steps, answers, requested) {
  const total = steps.length;
  const wanted = requested === RESULT ? total : Math.min(Number(requested) || 0, total);
  return Math.min(wanted, firstUnanswered(steps, answers));
}

export function hashFor(page, stepIndex, total) {
  if (!page) return '#/';
  if (stepIndex === undefined) return `#/${page}`;
  return `#/${page}/${stepIndex >= total ? RESULT : stepIndex}`;
}

// Where "Continue where you left off" goes. The place is saved as a question
// id (or "result"), so it still points at the same question after answers
// add or remove conditional questions before it.
export function resumeStep(steps, answers, savedId) {
  const i = savedId === RESULT ? steps.length : steps.findIndex((s) => s.id === savedId);
  return resolveStep(steps, answers, i === -1 ? firstUnanswered(steps, answers) : i);
}

// Order-independent comparison, so key order never makes a check look started.
function stable(v) {
  if (Array.isArray(v)) return `[${v.map(stable).join(',')}]`;
  if (v && typeof v === 'object') {
    return `{${Object.keys(v)
      .filter((k) => v[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stable(v[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(v ?? null);
}

export function isUntouched(initial, answers) {
  return Object.keys(initial).every((k) => stable(initial[k]) === stable(answers?.[k]));
}
