export const peso = (n) => `₱${Math.round(Number(n) || 0).toLocaleString('en-PH')}`;

export function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' });
}

export const yesNo = (v) => (v === true ? 'Yes' : v === false ? 'No' : 'Not answered');

export function copyText(text) {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text);
  return Promise.reject(new Error('Clipboard not available'));
}

export function downloadText(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function isEmpty(v) {
  return v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);
}

// Index of the first required question without an answer, or steps.length.
export function firstUnanswered(steps, answers) {
  const i = steps.findIndex((s) => s.required !== false && isEmpty(s.get(answers)));
  return i === -1 ? steps.length : i;
}
