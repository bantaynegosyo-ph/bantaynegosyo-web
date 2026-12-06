// Shared code for the weekly rule checks. Pure functions are exported for the
// tests; network calls take fetch as an argument so the tests can fake it.

import { createHash } from 'node:crypto';

export const ITEM_MARKER = 'rule-watch-item';
export const HEALTH_MARKER = 'rule-watch-health';
export const STALE_MARKER = 'stale-data-alarm';

// ---------------------------------------------------------------------------
// Parsing
// ---------------------------------------------------------------------------

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', hellip: '…' };

export function decodeEntities(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, code) => {
    if (code[0] === '#') {
      const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : m;
    }
    return ENTITIES[code.toLowerCase()] ?? m;
  });
}

export function cleanText(html) {
  // Feeds often escape the HTML inside a description, so strip tags again
  // after decoding.
  const stripTags = (t) => t.replace(/<\/?[a-z][^>]*>/gi, ' ');
  return stripTags(decodeEntities(stripTags(html.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1'))))
    .replace(/\s+/g, ' ')
    .trim();
}

function firstTag(block, names) {
  for (const name of names) {
    const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'));
    if (m) return m[1];
  }
  return null;
}

function resolveUrl(href, base) {
  try {
    const u = new URL(decodeEntities(href.trim()), base);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    return u.toString();
  } catch {
    return null;
  }
}

// RSS 2.0 <item>s and Atom <entry>s.
export function parseFeed(xml, baseUrl) {
  const items = [];
  const blocks = xml.match(/<(item|entry)(?:\s[^>]*)?>[\s\S]*?<\/\1>/gi) || [];
  for (const block of blocks) {
    const title = cleanText(firstTag(block, ['title']) || '');
    let link = firstTag(block, ['link']);
    if (link) link = cleanText(link);
    if (!link) {
      const atom = block.match(/<link\b[^>]*\bhref=["']([^"']+)["'][^>]*>/i);
      link = atom ? atom[1] : '';
    }
    const date = cleanText(firstTag(block, ['pubDate', 'published', 'updated', 'dc:date']) || '');
    const summary = cleanText(firstTag(block, ['description', 'summary']) || '').slice(0, 300);
    if (!title) continue;
    items.push({ title, url: link ? resolveUrl(link, baseUrl) : null, date: date || null, summary });
  }
  return items;
}

// Every link on an HTML page with enough text to be a title.
export function parseHtmlLinks(html, baseUrl) {
  const items = [];
  const seen = new Set();
  const re = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html))) {
    const hrefMatch = m[1].match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    if (!hrefMatch) continue;
    const url = resolveUrl(hrefMatch[1] ?? hrefMatch[2] ?? hrefMatch[3], baseUrl);
    if (!url) continue;
    let title = cleanText(m[2]);
    if (title.length < 15) {
      const attr = m[1].match(/\btitle\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
      if (attr) title = cleanText(attr[1] ?? attr[2]);
    }
    if (title.length < 15) continue;
    const key = `${normalizeUrl(url)}|${title}`;
    if (seen.has(key)) continue;
    seen.add(key);
    items.push({ title, url, date: null, summary: '' });
  }
  return items;
}

// ---------------------------------------------------------------------------
// Matching and de-duplication
// ---------------------------------------------------------------------------

export function compileWatchPatterns(ruleSources) {
  return ruleSources
    .filter((s) => s.watch && s.watch.length > 0)
    .map((s) => ({ id: s.id, name: s.name, patterns: s.watch.map((p) => new RegExp(p, 'i')) }));
}

// The rule sets an item is relevant to, with the words that matched.
export function matchItem(item, compiled) {
  const text = `${item.title} ${item.summary || ''} ${decodeURIComponent(item.url || '').replace(/[-_/]+/g, ' ')}`;
  const hits = [];
  for (const rs of compiled) {
    const words = [];
    for (const p of rs.patterns) {
      const m = text.match(p);
      if (m) words.push(m[0]);
    }
    if (words.length) hits.push({ id: rs.id, name: rs.name, words: [...new Set(words)] });
  }
  return hits;
}

export function normalizeUrl(url) {
  try {
    const u = new URL(url);
    u.hash = '';
    u.hostname = u.hostname.toLowerCase().replace(/^www\./, '');
    u.protocol = 'https:';
    for (const k of [...u.searchParams.keys()]) if (/^utm_/i.test(k)) u.searchParams.delete(k);
    return u.toString().replace(/\/$/, '');
  } catch {
    return url;
  }
}

export function itemKey(item) {
  const basis = item.url ? normalizeUrl(item.url) : `title:${item.title.toLowerCase()}`;
  return createHash('sha1').update(basis).digest('hex').slice(0, 16);
}

export function extractMarkers(text, marker) {
  const re = new RegExp(`<!-- ${marker}:([a-z0-9-]+) -->`, 'g');
  return [...(text || '').matchAll(re)].map((m) => m[1]);
}

// ---------------------------------------------------------------------------
// Fetching
// ---------------------------------------------------------------------------

export const USER_AGENT =
  'Mozilla/5.0 (compatible; bantaynegosyo-rule-watch/1.0; +https://github.com/bantaynegosyo-ph/bantaynegosyo-web)';

export async function fetchText(url, { fetchImpl = fetch, timeoutMs = 30000, retries = 1 } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetchImpl(url, {
        headers: { 'user-agent': USER_AGENT, accept: 'application/rss+xml, application/atom+xml, text/html;q=0.9, */*;q=0.5' },
        redirect: 'follow',
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (err) {
      lastError = err;
      if (attempt < retries) await new Promise((r) => setTimeout(r, 3000));
    }
  }
  throw lastError;
}

// Reads one source from feeds.json. Returns its items and whether the source
// looked healthy, so a site that moved or blocked us is reported instead of
// silently matching nothing.
export async function readSource(source, opts = {}) {
  try {
    const body = await fetchText(source.url, opts);
    const items = source.type === 'feed' ? parseFeed(body, source.url) : parseHtmlLinks(body, source.url);
    const expect = source.expect ? new RegExp(source.expect, 'i') : null;
    const expected = expect ? items.filter((i) => expect.test(`${i.title} ${i.url}`)) : items;
    if (items.length === 0) {
      return { source, items, ok: false, problem: 'the page had no items to read' };
    }
    if (expected.length === 0) {
      return { source, items, ok: false, problem: `none of its ${items.length} links looked like an issuance, so the page layout may have changed` };
    }
    return { source, items: source.onlyExpected ? expected : items, ok: true, problem: null };
  } catch (err) {
    const reason = err?.name === 'TimeoutError' ? 'timed out' : err?.message || String(err);
    return { source, items: [], ok: false, problem: `could not be fetched (${reason})` };
  }
}

// ---------------------------------------------------------------------------
// Issue bodies
// ---------------------------------------------------------------------------

function mdEscape(text) {
  return text.replace(/([\\`*_[\]<>|])/g, '\\$1');
}

export function buildFindingsBody({ findings, unhealthy, runUrl, today }) {
  const lines = [];
  lines.push(
    `The weekly rule-change watch found ${findings.length} new item${findings.length === 1 ? '' : 's'} on official sites that may affect the app's rules (checked ${today}).`,
    '',
    'Nothing in the app has changed. For each item, open it and decide:',
    '- **No effect:** tick the box.',
    '- **Rule changed:** update `src/lib/engine.js` (or the flow that uses it) in a pull request, then set `lastVerified` for that rule set in `src/lib/rule-sources.js`.',
    '',
    'Matches are by keyword only, so many will be unrelated.',
    ''
  );
  const byRuleSet = new Map();
  for (const f of findings) {
    const primary = f.hits[0];
    if (!byRuleSet.has(primary.id)) byRuleSet.set(primary.id, { name: primary.name, items: [] });
    byRuleSet.get(primary.id).items.push(f);
  }
  for (const { name, items } of byRuleSet.values()) {
    lines.push(`### ${name}`, '');
    for (const f of items) {
      const title = mdEscape(f.item.title.slice(0, 200));
      const link = f.item.url ? `[${title}](${f.item.url})` : title;
      const also = f.hits.slice(1).map((h) => h.name);
      const meta = [
        f.source.name,
        f.item.date,
        `matched: ${f.hits.flatMap((h) => h.words).slice(0, 4).map((w) => `"${mdEscape(w)}"`).join(', ')}`,
        also.length ? `also: ${also.join('; ')}` : null,
      ].filter(Boolean);
      lines.push(`- [ ] ${link}  `, `  ${meta.join(' · ')} <!-- ${ITEM_MARKER}:${f.key} -->`);
    }
    lines.push('');
  }
  if (unhealthy.length) {
    lines.push('### Sources the watch could not read', '');
    for (const u of unhealthy) lines.push(`- ${u.source.name} (${u.source.url}): ${u.problem}`);
    lines.push('');
  }
  if (runUrl) lines.push(`_Workflow run: ${runUrl}_`);
  return lines.join('\n');
}

export function buildHealthBody({ unhealthy, runUrl, today }) {
  return [
    `<!-- ${HEALTH_MARKER} -->`,
    `The weekly rule-change watch could not read ${unhealthy.length} source${unhealthy.length === 1 ? '' : 's'} on ${today}. Until this is fixed, new issuances from ${unhealthy.length === 1 ? 'it' : 'them'} will not be caught.`,
    '',
    ...unhealthy.map((u) => `- **${u.source.name}** (${u.source.url}): ${u.problem}`),
    '',
    'If a site moved, update its address in `scripts/rule-watch/feeds.json`. If a site blocks GitHub\'s servers, check it by hand each month or remove it from the list. This issue closes itself once every source can be read again.',
    '',
    runUrl ? `_Workflow run: ${runUrl}_` : '',
  ].join('\n');
}

export function buildStaleBody({ stale, maxAgeDays, runUrl, today }) {
  const lines = [
    `<!-- ${STALE_MARKER} -->`,
    `${stale.length} rule set${stale.length === 1 ? '' : 's'} in the app ${stale.length === 1 ? 'has' : 'have'} not been checked against ${stale.length === 1 ? 'its' : 'their'} sources in the last ${maxAgeDays} days (as of ${today}).`,
    '',
    'For each one, read the current version of every source listed. If the rules still hold, set `lastVerified` to the date you checked and `verifiedBy` to your name in `src/lib/rule-sources.js`. If they changed, fix the rule in the same pull request. This issue updates itself every week and closes once nothing is stale.',
    '',
  ];
  for (const s of stale) {
    lines.push(`### ${s.name}`, '', `- Status: ${s.reason}`, `- Used by: ${s.usedBy.join('; ')}`, '- Sources:');
    for (const src of s.sources) lines.push(`  - ${src}`);
    lines.push('');
  }
  if (runUrl) lines.push(`_Workflow run: ${runUrl}_`);
  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// GitHub issues
// ---------------------------------------------------------------------------

export function githubClient({ token, repo, fetchImpl = fetch }) {
  async function call(method, path, body) {
    const res = await fetchImpl(`https://api.github.com/repos/${repo}${path}`, {
      method,
      headers: {
        authorization: `Bearer ${token}`,
        accept: 'application/vnd.github+json',
        'x-github-api-version': '2022-11-28',
        'user-agent': 'bantaynegosyo-rule-watch',
        ...(body ? { 'content-type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const text = await res.text();
      const err = new Error(`${method} ${path}: HTTP ${res.status} ${text.slice(0, 300)}`);
      err.status = res.status;
      throw err;
    }
    return res.status === 204 ? null : res.json();
  }

  return {
    async ensureLabel(name, color, description) {
      try {
        await call('POST', '/labels', { name, color, description });
      } catch (err) {
        if (err.status !== 422) throw err; // 422: it already exists
      }
    },
    // Issues (not pull requests) with this label, any state.
    async listIssues(label, state = 'all') {
      const all = [];
      for (let page = 1; page <= 20; page++) {
        const batch = await call('GET', `/issues?labels=${encodeURIComponent(label)}&state=${state}&per_page=100&page=${page}`);
        all.push(...batch.filter((i) => !i.pull_request));
        if (batch.length < 100) break;
      }
      return all;
    },
    createIssue: (title, body, labels) => call('POST', '/issues', { title, body, labels }),
    updateIssue: (number, fields) => call('PATCH', `/issues/${number}`, fields),
    comment: (number, body) => call('POST', `/issues/${number}/comments`, { body }),
  };
}

// Opens one issue identified by marker, or updates it if it is already open.
// Pass body null to close it (with a comment) when the problem has gone away.
export async function upsertMarkedIssue(gh, { label, marker, title, body, closeComment }) {
  const open = (await gh.listIssues(label, 'open')).find((i) => (i.body || '').includes(`<!-- ${marker} -->`));
  if (body === null) {
    if (open) {
      await gh.comment(open.number, closeComment);
      await gh.updateIssue(open.number, { state: 'closed', state_reason: 'completed' });
      return { action: 'closed', number: open.number };
    }
    return { action: 'none' };
  }
  if (open) {
    await gh.updateIssue(open.number, { title, body });
    return { action: 'updated', number: open.number };
  }
  const created = await gh.createIssue(title, body, [label]);
  return { action: 'created', number: created.number };
}

export function parseArgs(argv) {
  return { dryRun: argv.includes('--dry-run') || !process.env.GITHUB_TOKEN };
}
