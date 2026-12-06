// Runs the reports function against a real local Postgres with the
// committed migrations applied.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { NetlifyDB } from '@netlify/database-dev';
import { Client } from 'pg';
import { REPORT_CONSENT_VERSION } from '../../src/lib/report-options.js';
import { purgeWaitReports } from './reports-retention.mjs';

let db;
let handler;
let closeDatabase;

beforeAll(async () => {
  db = new NetlifyDB();
  process.env.NETLIFY_DB_URL = await db.start();
  await db.applyMigrations('./netlify/database/migrations');
  ({ default: handler, closeDatabase } = await import('../functions/reports.mjs'));
}, 60000);

afterAll(async () => {
  await closeDatabase?.();
  await db?.stop();
});

const call = (method, body, ip = '203.0.113.7') =>
  handler(
    new Request('http://localhost/api/reports', {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    }),
    { ip }
  );

const start = {
  action: 'start',
  consent: true,
  consentVersion: REPORT_CONSENT_VERSION,
  agency: 'BFP',
  place: 'ncr-makati',
  service: 'bfp-fsic-business',
  complexity: 'SIMPLE',
  submittedOn: '2026-11-16',
};

describe('reports function', () => {
  it('starts, finishes and counts a report, without storing extra fields', async () => {
    const res = await call('POST', { ...start, name: 'Juan dela Cruz' });
    expect(res.status).toBe(201);
    const { id, token } = await res.json();

    expect((await call('POST', { action: 'finish', id, token: 'wrong', outcome: 'denied' })).status).toBe(404);
    const done = await call('POST', { action: 'finish', id, token, outcome: 'released', releasedOn: '2026-11-20' });
    expect(done.status).toBe(200);

    const totals = await (await call('GET')).json();
    expect(totals.totalReports).toBe(1);
    expect(totals.offices[0]).toMatchObject({ agency: 'BFP', place: 'ncr-makati', reports: 1, finished: 1, figure: null });
    expect(JSON.stringify(totals)).not.toMatch(/Juan|token|id"/);
  });

  it('rejects invalid reports and limits each visitor to 10 a day', async () => {
    expect((await call('POST', { ...start, place: 'Somewhere' })).status).toBe(400);
    const ip = '198.51.100.9';
    for (let i = 0; i < 10; i++) expect((await call('POST', start, ip)).status).toBe(201);
    expect((await call('POST', start, ip)).status).toBe(429);
  });

  it('deletes a report only with its token', async () => {
    const { id, token } = await (await call('POST', start, '192.0.2.50')).json();
    const before = (await (await call('GET')).json()).totalReports;
    expect(await (await call('POST', { action: 'delete', id, token: 'wrong' })).json()).toEqual({ ok: true, deleted: 0 });
    expect(await (await call('POST', { action: 'delete', id, token })).json()).toEqual({ ok: true, deleted: 1 });
    expect((await (await call('GET')).json()).totalReports).toBe(before - 1);
    expect((await call('POST', { action: 'finish', id, token, outcome: 'denied' })).status).toBe(404);
  });

  it('retention removes old reports and old rate-limit rows only', async () => {
    const client = new Client({ connectionString: process.env.NETLIFY_DB_URL });
    await client.connect();
    try {
      await client.query('TRUNCATE wait_reports, wait_report_limits');
      const insert = (when) =>
        client.query(
          `INSERT INTO wait_reports (token_hash, agency, place, service, complexity, submitted_on, consent_version)
           VALUES ('x', 'BFP', 'ncr-makati', 'bfp-fsic-business', 'SIMPLE', ${when}, 'v')`
        );
      await insert(`CURRENT_DATE - INTERVAL '24 months' - INTERVAL '1 day'`);
      await insert(`CURRENT_DATE - INTERVAL '23 months'`);
      await client.query(`INSERT INTO wait_report_limits (ip_hash, day, count) VALUES
        ('old', CURRENT_DATE - 3, 1), ('recent', CURRENT_DATE - 1, 1), ('today', CURRENT_DATE, 1)`);

      // Minimal stand-in for getDatabase(): a tagged template over this client.
      const db = {
        sql: async (strings, ...values) => {
          const text = strings.reduce((acc, s, i) => acc + s + (i < values.length ? `$${i + 1}` : ''), '');
          return (await client.query(text, values)).rows;
        },
      };
      expect(await purgeWaitReports(db)).toEqual({ reports: 1, limits: 1 });
      expect((await client.query('SELECT count(*)::int AS n FROM wait_reports')).rows[0].n).toBe(1);
      const left = await client.query('SELECT ip_hash FROM wait_report_limits ORDER BY ip_hash');
      expect(left.rows.map((r) => r.ip_hash)).toEqual(['recent', 'today']);
    } finally {
      await client.end();
    }
  });
});
