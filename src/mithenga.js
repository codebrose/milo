// ADAPTER: the URL, headers and field names below are PLACEHOLDERS.
// Replace them with what Mithenga's documentation specifies.
import { timingSafeEqual } from 'node:crypto';
import { config } from './config.js';

export function verify(req) {
  const given = Buffer.from(String(req.headers['x-webhook-secret'] || ''));
  const want = Buffer.from(config.secret);
  return given.length === want.length && timingSafeEqual(given, want);
}

export const parse = body => ({
  id: String(body?.id || ''),
  from: String(body?.from || '').replace(/\D/g, ''),
  text: typeof body?.text === 'string' ? body.text.slice(0, 2000) : ''
});

export async function send(text, to = config.owner) {
  if (!config.apiUrl) return console.log(`[dry run] to ${to}:`, text);
  const res = await fetch(`${config.apiUrl}/messages`, {
    method: 'POST',
    headers: { authorization: `Bearer ${config.apiToken}`, 'content-type': 'application/json' },
    body: JSON.stringify({ accountId: config.accountId, to, text }),
    signal: AbortSignal.timeout(20000)
  });
  if (!res.ok) throw new Error(`Mithenga ${res.status}`);
}
