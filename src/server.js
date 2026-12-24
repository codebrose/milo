import { createServer } from 'node:http';
import { config } from './config.js';
import { get, run } from './db.js';
import { verify, parse, send } from './mithenga.js';
import { respond } from './agent.js';
import { tick } from './scheduler.js';

let busy = false; // single-process lock; this deployment assumes exactly one Milo instance
async function drain() {
  if (busy) return;
  busy = true;
  try {
    let m;
    while ((m = get('SELECT * FROM inbox WHERE done=0 ORDER BY rowid LIMIT 1'))) {
      try {
        // Store the reply first so a failed send never repeats actions
        const reply = m.reply || await respond(m.text);
        run('UPDATE inbox SET reply=? WHERE id=?', reply, m.id);
        await send(reply);
        run('UPDATE inbox SET done=1 WHERE id=?', m.id);
      } catch (err) {
        console.error(`drain inbox ${m.id}: ${err.message}`);
        // attempts is read pre-increment, so attempts+1 is the post-increment count; retire after the 3rd failure
        run('UPDATE inbox SET attempts=attempts+1, done=(attempts+1>=3) WHERE id=?', m.id);
        break;
      }
    }
  } finally { busy = false; }
}

createServer(async (req, res) => {
  const end = code => res.writeHead(code).end();
  if (req.url === '/health') return end(200);
  if (req.method !== 'POST' || req.url !== '/webhook') return end(404);
  try {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      chunks.push(chunk);
      size += chunk.length;
      if (size > 100000) return end(413);
    }
    // HMAC verification needs the exact received bytes, so read the body first, then verify.
    const raw = Buffer.concat(chunks);
    if (!verify(raw, req)) { console.error('webhook: invalid signature'); return end(401); }
    const body = JSON.parse(raw.toString());
    // TEMP instrumentation: logs verified inbound payloads so real Mithenga deliveries can be
    // mapped onto parse(). Remove once parse() matches the actual field names.
    console.log('MITHENGA PAYLOAD:', JSON.stringify(body, null, 2));
    const m = parse(body);
    console.log('MILO PARSED:', JSON.stringify(m));
    if (m.id && m.text && m.from === config.owner) run('INSERT OR IGNORE INTO inbox(id,text) VALUES(?,?)', m.id, m.text);
    end(200);
    drain();
  } catch (err) {
    console.error(`webhook: ${err.message}`);
    end(400);
  }
}).listen(config.port, () => console.log(`Milo listening on ${config.port}`));

setInterval(() => { drain(); tick().catch(err => console.error(err.message)); }, 30000);
