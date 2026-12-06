// Anonymous wait-time reports.
//   GET  /api/reports                 -> totals that are safe to publish
//   POST /api/reports {action:"start"}  -> stores a new report, returns { id, token }
//   POST /api/reports {action:"finish"} -> updates a report, given its id and token
//   POST /api/reports {action:"delete"} -> deletes a report, given its id and token
// Nothing personal is stored. See netlify/database/migrations for the schema.
import { createHash, randomBytes } from 'node:crypto';
import { getDatabase } from '@netlify/database';
import { checkFinish, checkStart, summarize } from '../lib/reports.mjs';

const MAX_STARTS_PER_DAY = 10;
// Fallback when REPORT_HASH_SALT is not set: random per function instance,
// so the daily limit still works within an instance but hashes can't be linked.
const SALT = process.env.REPORT_HASH_SALT || randomBytes(32).toString('hex');

// One client per function instance: getDatabase() opens a new pool each call.
let database;
const getDb = () => (database ??= getDatabase());
// For tests: closes the pool.
export const closeDatabase = () => database?.pool?.end();

const sha256 = (s) => createHash('sha256').update(s).digest('hex');

function manilaToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date());
}

const json = (data, status = 200, headers = {}) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

async function underDailyLimit(db, ip, today) {
  const ipHash = sha256(`${SALT}|${today}|${ip || 'unknown'}`);
  await db.sql`DELETE FROM wait_report_limits WHERE day < ${today}::date - 1`;
  const [row] = await db.sql`
    INSERT INTO wait_report_limits (ip_hash, day, count) VALUES (${ipHash}, ${today}, 1)
    ON CONFLICT (ip_hash, day) DO UPDATE SET count = wait_report_limits.count + 1
    RETURNING count`;
  return row.count <= MAX_STARTS_PER_DAY;
}

export default async (req, context) => {
  const db = getDb();
  const today = manilaToday();

  if (req.method === 'GET') {
    const rows = await db.sql`
      SELECT agency, place, service, status, confirmed,
             to_char(submitted_on, 'YYYY-MM-DD') AS "submittedOn",
             to_char(released_on, 'YYYY-MM-DD') AS "releasedOn"
      FROM wait_reports`;
    return json(summarize(rows, today), 200, { 'Cache-Control': 'public, max-age=300' });
  }

  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  if (!(req.headers.get('content-type') || '').includes('application/json')) return json({ error: 'bad_request' }, 415);

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'bad_request' }, 400);
  }

  if (body?.action === 'start') {
    const check = checkStart(body, today);
    if (!check.ok) return json({ error: check.error }, check.error === 'spam' ? 200 : 400);
    if (!(await underDailyLimit(db, context.ip, today))) return json({ error: 'rate_limited' }, 429);
    const v = check.value;
    const token = randomBytes(24).toString('base64url');
    const [row] = await db.sql`
      INSERT INTO wait_reports (token_hash, agency, place, service, complexity, submitted_on, consent_version)
      VALUES (${sha256(token)}, ${v.agency}, ${v.place}, ${v.service}, ${v.complexity}, ${v.submittedOn}, ${v.consentVersion})
      RETURNING id`;
    return json({ id: row.id, token }, 201);
  }

  if (body?.action === 'finish' || body?.action === 'delete') {
    const { id, token } = body;
    if (typeof id !== 'string' || typeof token !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) {
      return json({ error: 'not_found' }, 404);
    }
    if (body.action === 'delete') {
      const gone = await db.sql`DELETE FROM wait_reports WHERE id = ${id} AND token_hash = ${sha256(token)} RETURNING 1`;
      // Already gone counts as done, so a retry after a lost reply still works.
      return json({ ok: true, deleted: gone.length });
    }
    const [report] = await db.sql`
      SELECT id, status, to_char(submitted_on, 'YYYY-MM-DD') AS "submittedOn"
      FROM wait_reports WHERE id = ${id} AND token_hash = ${sha256(token)}`;
    if (!report) return json({ error: 'not_found' }, 404);
    const check = checkFinish(body, report, today);
    if (!check.ok) return json({ error: check.error }, 400);
    const v = check.value;
    await db.sql`
      UPDATE wait_reports SET
        status = ${v.status},
        released_on = ${v.releasedOn ?? null},
        submitted_on = ${v.submittedOn ?? report.submittedOn},
        restarts = restarts + ${v.restarted ? 1 : 0},
        updated_at = NOW()
      WHERE id = ${id}`;
    return json({ ok: true, status: v.status });
  }

  return json({ error: 'bad_request' }, 400);
};

export const config = { path: '/api/reports' };
