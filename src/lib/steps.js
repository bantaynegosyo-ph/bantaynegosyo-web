// Shared answer checks for wizard questions. The Wizard uses them when the
// person taps Continue, and App uses them so a saved link or old saved answers
// can never open a later question or the result with an invalid answer.

export function isEmpty(v) {
  return v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);
}

// The message to show for this question's current answer, or null if it is fine.
export function stepError(step, answers) {
  const value = step.get(answers);
  if (isEmpty(value)) {
    return step.required === false
      ? null
      : step.requiredMessage || 'Please answer this question to continue.';
  }
  if (step.field === 'date') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(new Date(`${value}T00:00:00`).getTime())) {
      return 'Please choose a valid date.';
    }
    if (step.max && value > step.max) return 'This date is in the future. Please check it.';
  }
  if (step.field === 'number') {
    const n = Number(value);
    const min = step.min ?? 0;
    if (!Number.isFinite(n)) return 'Please enter a number.';
    if (n < min) return min > 0 ? `Please enter ${min} or more.` : 'Please enter 0 or more.';
    if (step.integer && !Number.isInteger(n)) return 'Please enter a whole number.';
  }
  return step.validate?.(value, answers) ?? null;
}

// Index of the first question that still needs a valid answer, or steps.length.
export function firstUnanswered(steps, answers) {
  const i = steps.findIndex((s) => stepError(s, answers) !== null);
  return i === -1 ? steps.length : i;
}

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// Makes saved answers safe to use: anything that is missing, the wrong type,
// or from an older version of the app falls back to the flow's starting value.
export function normalizeAnswers(initial, saved, fix = (a) => a) {
  if (!isPlainObject(saved)) return initial;
  const out = { ...initial };
  for (const key of Object.keys(initial)) {
    const v = saved[key];
    if (v === undefined) continue;
    if (Array.isArray(initial[key])) {
      if (Array.isArray(v)) out[key] = v;
    } else if (v === null || ['string', 'number', 'boolean'].includes(typeof v)) {
      out[key] = v;
    }
  }
  try {
    return fix(out);
  } catch {
    return initial;
  }
}

export const keepObjects = (list) => list.filter(isPlainObject);
