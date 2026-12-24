// ADAPTER FOR MITHENGA (outbound half per current developer docs):
//   base URL from MITHENGA_API_BASE_URL (e.g. https://mithenga.com/api/v1)
//   auth: X-API-Key header (MITHENGA_API_KEY)
//   send: POST /accounts/:id/messages/send  (:id = MITHENGA_ACCOUNT_ID)
// The outbound body below ({to, text}) and the webhook half (verify/parse) are still
// placeholder shapes: Mithenga's public docs do not document the inbound payload or the
// webhook signature algorithm. Finalize both against the webhook "Test" delivery details.
import { timingSafeEqual } from 'node:crypto';
import { config } from './config.js';

// PLACEHOLDER: replace with Mithenga's real webhook signature validation once the
// signature header name and algorithm are known. Shared-secret compare stays as a
// stopgap so the endpoint is not wide open in the meantime.
export function verify(req) {
  const given = Buffer.from(String(req.headers['x-webhook-secret'] || ''));
  const want = Buffer.from(config.secret);
  return given.length === want.length && timingSafeEqual(given, want);
}

// PLACEHOLDER field names: {id, from, text}. Re-map here once the real webhook body is known.
export const parse = body => ({
  id: String(body?.id || ''),
  from: String(body?.from || '').replace(/\D/g, ''),
  text: typeof body?.text === 'string' ? body.text.slice(0, 2000) : ''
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
