// Runs the reports function against a real local Postgres with the
// committed migrations applied.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { NetlifyDB } from '@netlify/database-dev';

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
});
