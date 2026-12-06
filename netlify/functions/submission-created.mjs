// Runs on every verified Netlify Forms submission (event-triggered function,
// named after the event) and emails new leads through Resend.
// Environment variables:
//   RESEND_API_KEY   a sending-only Resend key (secret)
//   LEAD_ALERT_TO    where alerts go
//   LEAD_ALERT_FROM  a sender on a domain verified in Resend
import { leadAlert } from '../lib/lead-alert.mjs';

export default async (req) => {
  const { payload } = await req.json();
  if (payload?.form_name !== 'lead') return new Response('ignored');

  const { RESEND_API_KEY: key, LEAD_ALERT_TO: to, LEAD_ALERT_FROM: from } = process.env;
  if (!key || !to || !from) {
    console.warn('submission-created: Resend settings missing, no alert sent.');
    return new Response('not configured');
  }

  const { subject, text, replyTo } = leadAlert(payload);
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': `lead-${payload.id}`,
    },
    body: JSON.stringify({ from, to: to.split(',').map((s) => s.trim()), subject, text, reply_to: replyTo }),
  });
  if (!res.ok) console.error(`submission-created: Resend returned HTTP ${res.status}`);
  return new Response('ok');
};
