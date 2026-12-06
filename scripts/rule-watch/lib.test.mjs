import { describe, expect, it, vi } from 'vitest';
import { RULE_SOURCES } from '../../src/lib/rule-sources.js';
import {
  HEALTH_MARKER,
  ITEM_MARKER,
  buildFindingsBody,
  compileWatchPatterns,
  extractMarkers,
  itemKey,
  matchItem,
  parseFeed,
  parseHtmlLinks,
  readSource,
  upsertMarkedIssue,
} from './lib.mjs';

const compiled = compileWatchPatterns(RULE_SOURCES);
const ids = (title, summary = '') => matchItem({ title, summary, url: null }, compiled).map((h) => h.id);

describe('parsing', () => {
  it('reads RSS items, including CDATA and entities', () => {
    const xml = `<rss><channel><title>Site</title>
      <item><title><![CDATA[RMC No. 99-2026 &#8211; Revised schedule of compromise penalties]]></title>
        <link>https://example.gov.ph/rmc-99-2026/</link><pubDate>Mon, 30 Nov 2026 08:00:00 +0800</pubDate>
        <description>&lt;p&gt;Amends RMO 7-2015&lt;/p&gt;</description></item>
      <item><title>Second</title><link>/relative</link></item>
    </channel></rss>`;
    const items = parseFeed(xml, 'https://example.gov.ph/feed/');
    expect(items).toHaveLength(2);
    expect(items[0].title).toBe('RMC No. 99-2026 – Revised schedule of compromise penalties');
    expect(items[0].date).toContain('30 Nov 2026');
    expect(items[0].summary).toBe('Amends RMO 7-2015');
    expect(items[1].url).toBe('https://example.gov.ph/relative');
  });

  it('reads Atom entries', () => {
    const xml = `<feed><entry><title>Memo</title><link rel="alternate" href="https://x.gov.ph/a"/><updated>2026-11-01</updated></entry></feed>`;
    expect(parseFeed(xml, 'https://x.gov.ph/')).toEqual([
      { title: 'Memo', url: 'https://x.gov.ph/a', date: '2026-11-01', summary: '' },
    ]);
  });

  it('reads page links, skipping short, duplicate and non-web links', () => {
    const html = `<nav><a href="/">Home</a></nav>
      <a href="/issuances/rmo-2-2026.pdf"><span>RMO No. 2-2026</span> Guidelines on letters of authority</a>
      <a href='/issuances/rmo-2-2026.pdf'>RMO No. 2-2026 Guidelines on letters of authority</a>
      <a href="mailto:x@y.ph">Write to the information office</a>
      <a href="/x" title="Fire Safety Inspection Certificate guidelines">PDF</a>`;
    const items = parseHtmlLinks(html, 'https://bir.example/list');
    expect(items.map((i) => i.title)).toEqual([
      'RMO No. 2-2026 Guidelines on letters of authority',
      'Fire Safety Inspection Certificate guidelines',
    ]);
    expect(items[0].url).toBe('https://bir.example/issuances/rmo-2-2026.pdf');
  });
});

describe('matching', () => {
  it('maps issuances to the rule sets they touch', () => {
    expect(ids('Revenue Memorandum Circular on cancellation of registration under BIR Form 1905')).toEqual(['closure-filing-penalties']);
    expect(ids('Guidelines on the issuance of electronic Letters of Authority (eLA)')).toEqual(['loa-rules']);
    expect(ids('ARTA MC on processing time under RA 11032')).toEqual(['arta-processing-limits']);
    expect(ids('Revised IRR of the Fire Code: FSIC requirements')).toContain('bfp-fire-code');
  });

  it('ignores unrelated posts, including holiday proclamations', () => {
    expect(ids('Proclamation declaring December 26 a special non-working day')).toEqual([]);
    expect(ids('President meets ASEAN leaders')).toEqual([]);
  });

  it('identifies the same page across small URL differences', () => {
    const a = itemKey({ title: 'A', url: 'https://www.bir.gov.ph/x/?utm_source=fb#top' });
    const b = itemKey({ title: 'B', url: 'http://bir.gov.ph/x' });
    expect(a).toBe(b);
  });
});

describe('issue bodies', () => {
  it('marks each reported item so it is not reported again', () => {
    const item = { title: 'RMO on letters of authority', url: 'https://bir.gov.ph/rmo', date: null, summary: '' };
    const key = itemKey(item);
    const body = buildFindingsBody({
      findings: [{ item, key, hits: matchItem(item, compiled), source: { name: 'BIR' } }],
      unhealthy: [{ source: { name: 'BFP', url: 'https://bfp.gov.ph/feed/' }, problem: 'could not be fetched (HTTP 403)' }],
      runUrl: null,
      today: '2026-12-07',
    });
    expect(extractMarkers(body, ITEM_MARKER)).toEqual([key]);
    expect(body).toContain('- [ ] [RMO on letters of authority](https://bir.gov.ph/rmo)');
    expect(body).toContain('BFP (https://bfp.gov.ph/feed/): could not be fetched (HTTP 403)');
  });
});

describe('readSource', () => {
  const ok = (text) => vi.fn(async () => ({ ok: true, status: 200, text: async () => text }));

  it('reports a page whose links no longer look like issuances', async () => {
    const r = await readSource(
      { name: 'BIR', type: 'html', url: 'https://bir.example/', expect: '\\bRMC\\b', onlyExpected: true },
      { fetchImpl: ok('<a href="/about">About the Bureau of Internal Revenue</a>'), retries: 0 }
    );
    expect(r.ok).toBe(false);
    expect(r.problem).toMatch(/layout may have changed/);
  });

  it('reports HTTP errors', async () => {
    const fetchImpl = vi.fn(async () => ({ ok: false, status: 403, text: async () => '' }));
    const r = await readSource({ name: 'X', type: 'feed', url: 'https://x.example/feed' }, { fetchImpl, retries: 0 });
    expect(r).toMatchObject({ ok: false, problem: 'could not be fetched (HTTP 403)' });
  });

  it('keeps only expected items when asked', async () => {
    const html = '<a href="/a">RMC No. 1-2026 Something long enough</a><a href="/b">Contact the information office</a>';
    const r = await readSource(
      { name: 'BIR', type: 'html', url: 'https://bir.example/', expect: '\\bRMC\\b', onlyExpected: true },
      { fetchImpl: ok(html), retries: 0 }
    );
    expect(r.ok).toBe(true);
    expect(r.items.map((i) => i.title)).toEqual(['RMC No. 1-2026 Something long enough']);
  });
});

describe('upsertMarkedIssue', () => {
  function fakeGh(openIssues) {
    return {
      listIssues: vi.fn(async () => openIssues),
      createIssue: vi.fn(async () => ({ number: 9 })),
      updateIssue: vi.fn(async () => ({})),
      comment: vi.fn(async () => ({})),
    };
  }
  const marker = HEALTH_MARKER;
  const mine = { number: 3, body: `<!-- ${marker} -->\nold` };
  const other = { number: 4, body: 'someone else' };

  it('creates when none is open', async () => {
    const gh = fakeGh([other]);
    expect(await upsertMarkedIssue(gh, { label: 'l', marker, title: 't', body: 'b' })).toEqual({ action: 'created', number: 9 });
  });

  it('updates the open one', async () => {
    const gh = fakeGh([other, mine]);
    expect(await upsertMarkedIssue(gh, { label: 'l', marker, title: 't', body: 'b' })).toEqual({ action: 'updated', number: 3 });
    expect(gh.updateIssue).toHaveBeenCalledWith(3, { title: 't', body: 'b' });
  });

  it('closes it with a comment once the problem is gone', async () => {
    const gh = fakeGh([mine]);
    expect(await upsertMarkedIssue(gh, { label: 'l', marker, title: 't', body: null, closeComment: 'fixed' })).toEqual({ action: 'closed', number: 3 });
    expect(gh.comment).toHaveBeenCalledWith(3, 'fixed');
  });
});
