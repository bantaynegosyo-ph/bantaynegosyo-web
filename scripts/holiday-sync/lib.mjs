// Pure helpers for the daily holiday check. No network, no file access, so
// they can be unit-tested.
//
// BetterGov.ph keeps its holiday list in a TypeScript file. We never run that
// file: we read it as text and pull out each holiday's date, name, type and
// basis with patterns. Only regular holidays and special (non-working) days
// are kept, since special (working) days are ordinary workdays.

const ENTRY = /\{[^{}]*?\bdate:\s*['"](\d{4}-\d{2}-\d{2})['"][^{}]*?\}/g;

function field(block, key) {
  const m = block.match(new RegExp(`\\b${key}:\\s*(?:'((?:[^'\\\\]|\\\\.)*)'|"((?:[^"\\\\]|\\\\.)*)")`));
  if (!m) return null;
  return (m[1] ?? m[2]).replace(/\\(.)/g, '$1');
}

const DAY_OFF_TYPES = new Set(['regular', 'special-non-working']);
const KNOWN_TYPES = new Set([...DAY_OFF_TYPES, 'special-working']);

// Returns { days: [{ date, name, basis }], verifiedOn, sources }.
// Throws if the file no longer looks like what we expect, so a format change
// upstream fails the job loudly instead of quietly emptying our list.
export function parseUpstream(text) {
  const days = [];
  for (const m of text.matchAll(ENTRY)) {
    const block = m[0];
    const date = m[1];
    const type = field(block, 'type');
    const name = field(block, 'name');
    if (!type || !KNOWN_TYPES.has(type)) {
      throw new Error(`Unknown holiday type "${type}" for ${date}`);
    }
    if (!name) throw new Error(`Holiday on ${date} has no name`);
    if (!DAY_OFF_TYPES.has(type)) continue;
    days.push({ date, name, basis: field(block, 'basis') ?? '' });
  }
  const verifiedOn = text.match(/HOLIDAYS_VERIFIED_ON\s*=\s*['"](\d{4}-\d{2}-\d{2})['"]/)?.[1] ?? null;
  const sources = [...text.matchAll(/\burl:\s*['"](https:\/\/[^'"]+)['"]/g)].map((s) => s[1]);
  return { days: dedupe(days), verifiedOn, sources: [...new Set(sources)] };
}

function dedupe(days) {
  const byDate = new Map();
  for (const d of days) if (!byDate.has(d.date)) byDate.set(d.date, d);
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

const yearOf = (iso) => Number(iso.slice(0, 4));

// Sanity checks on the parsed upstream list. A year with very few days off
// most likely means the file changed shape, not that holidays were removed.
export function checkUpstream(days, fromYear) {
  const problems = [];
  const counts = new Map();
  for (const d of days) {
    const [y, m, dd] = d.date.split('-').map(Number);
    const real = new Date(Date.UTC(y, m - 1, dd));
    if (real.getUTCMonth() !== m - 1 || real.getUTCDate() !== dd) {
      problems.push(`${d.date} is not a real date`);
    }
    counts.set(y, (counts.get(y) ?? 0) + 1);
  }
  for (const [year, n] of counts) {
    if (year >= fromYear && n < 15) {
      problems.push(`${year} has only ${n} days off upstream (expected at least 15)`);
    }
  }
  if (![...counts.keys()].some((y) => y >= fromYear)) {
    problems.push(`no holidays for ${fromYear} or later upstream`);
  }
  return problems;
}

// Merges upstream into ours. Past years (before fromYear) stay as they are, so
// old deadlines never change. For fromYear and later, every year BetterGov
// lists replaces ours; a year only we list is kept and reported.
export function mergeHolidays(ours, upstream, fromYear) {
  const upstreamYears = new Set(upstream.map((d) => yearOf(d.date)).filter((y) => y >= fromYear));
  const oursByDate = new Map(ours.map((d) => [d.date, d]));
  const merged = ours.filter((d) => !upstreamYears.has(yearOf(d.date)));
  for (const d of upstream) {
    if (!upstreamYears.has(yearOf(d.date))) continue;
    // Keep our own wording when the date is unchanged; take upstream's otherwise.
    merged.push(oursByDate.get(d.date) ?? { date: d.date, name: d.name, basis: d.basis });
  }
  merged.sort((a, b) => a.date.localeCompare(b.date));

  const mergedDates = new Set(merged.map((d) => d.date));
  const added = merged.filter((d) => !oursByDate.has(d.date));
  const removed = ours.filter((d) => !mergedDates.has(d.date));
  const oursOnlyYears = [...new Set(ours.map((d) => yearOf(d.date)))].filter(
    (y) => y >= fromYear && !upstreamYears.has(y),
  );
  return { merged, added, removed, oursOnlyYears };
}

export function prBody({ added, removed, oursOnlyYears, verifiedOn, sources, upstreamUrl }) {
  const row = (d) => `| ${d.date} | ${weekday(d.date)} | ${d.name} | ${d.basis || 'not given'} |`;
  const table = (list) =>
    ['| Date | Day | Holiday | Basis |', '|---|---|---|---|', ...list.map(row)].join('\n');
  const parts = [
    'BetterGov.ph\'s holiday list no longer matches ours. This pull request changes `src/lib/ph-holidays.json` to match it for this year onward.',
    '',
    '**These dates change every legal deadline and ARTA letter on the site. Before merging, check each one against the proclamation in the [Official Gazette](https://www.officialgazette.gov.ph/) or [Lawphil](https://lawphil.net/executive/proc/proc.html).** BetterGov.ph is volunteer-run, not an official source.',
  ];
  if (added.length) parts.push('', `### Added (${added.length})`, '', table(added));
  if (removed.length) parts.push('', `### Removed (${removed.length})`, '', table(removed));
  if (oursOnlyYears.length) {
    parts.push('', `BetterGov.ph has no list for ${oursOnlyYears.join(', ')}, so those years were left as they are.`);
  }
  parts.push(
    '',
    '### Where this came from',
    '',
    `- Compared with [BetterGov.ph's holiday list](${upstreamUrl})${verifiedOn ? `, which its volunteers last checked on ${verifiedOn}` : ''}.`,
  );
  for (const s of sources.slice(-6)) parts.push(`- Source cited there: ${s}`);
  parts.push(
    '',
    'Only the dates, names and proclamation numbers were taken. These are facts from public-domain government proclamations; BetterGov.ph\'s own text is not copied.',
    '',
    '_Opened by the daily holiday check (`.github/workflows/holiday-sync.yml`). If you close it without merging, this same change is not proposed again; a different change opens a new pull request._',
  );
  return parts.join('\n') + '\n';
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
function weekday(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}

// The current year in the Philippines.
export function manilaYear(now = new Date()) {
  return Number(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric' }).format(now));
}
