// ADAPTER FOR MITHENGA.
// Outbound (per developer docs): X-API-Key auth, POST /accounts/:id/messages/send,
// :id = MITHENGA_ACCOUNT_ID, base URL = MITHENGA_API_BASE_URL (e.g. https://mithenga.com/api/v1).
// Inbound: HMAC-SHA256 webhook signature over the raw request body, header
// 'x-mithenga-signature', scheme "sha256=<hex>" — header name and scheme still need
// confirming against a real webhook "Test" delivery, as do the parse() field names.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { config } from './config.js';

// rawBody is the exact request bytes (Buffer preferred); a string must be the raw undecoded payload.
export function verify(rawBody, req) {
  const signature = String(req.headers['x-mithenga-signature'] || '');
  const expected = 'sha256=' + createHmac('sha256', config.secret).update(rawBody).digest('hex');
  const given = Buffer.from(signature);
  const want = Buffer.from(expected);
  return given.length === want.length && timingSafeEqual(given, want);
}

// Inbound field mapping confirmed from a real Mithenga webhook delivery:
// id = data.messageId, from = data.waId, text = data.body.
export const parse = body => ({
  id: String(body?.data?.messageId || ''),
  from: String(body?.data?.waId || '').replace(/\D/g, ''),
  text: typeof body?.data?.body === 'string' ? body.data.body.slice(0, 2000) : ''
});

export async function send(text, to = config.owner) {
  if (!config.apiUrl) return console.log(`[dry run] to ${to}:`, text);
  const url = `${config.apiUrl.replace(/\/+$/, '')}/accounts/${config.accountId}/messages/send`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'X-API-Key': config.apiKey, 'content-type': 'application/json' },
    body: JSON.stringify({ to, text }),
    signal: AbortSignal.timeout(20000)
  });
  if (!res.ok) throw new Error(`Mithenga ${res.status} from ${res.url}: ${(await res.text().catch(() => '')).slice(0, 200)}`);
}
