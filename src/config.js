const e = process.env;
export const config = {
  port: Number(e.PORT || 3000),
  db: e.DATABASE_PATH || './milo.sqlite',
  tz: e.TIMEZONE || 'Africa/Blantyre',
  ollamaUrl: e.OLLAMA_BASE_URL || 'http://127.0.0.1:11434',
  model: e.OLLAMA_MODEL || 'qwen3.5:4b',
  apiUrl: (e.MITHENGA_API_BASE_URL || '').replace(/\/+$/, ''),
  apiKey: e.MITHENGA_API_KEY || e.MITHENGA_API_TOKEN || '',
  accountId: e.MITHENGA_ACCOUNT_ID || '',
  secret: e.MITHENGA_WEBHOOK_SECRET || '',
  owner: (e.WHATSAPP_ALLOWED_NUMBER || '').replace(/\D/g, ''),
  quietStart: Number(e.QUIET_START ?? 21),
  quietEnd: Number(e.QUIET_END ?? 7),
  maxPerHour: Number(e.MAX_PROACTIVE_PER_HOUR || 4)
};
if (!config.secret || !config.owner) throw new Error('Set MITHENGA_WEBHOOK_SECRET and WHATSAPP_ALLOWED_NUMBER');
if (!Number.isInteger(config.port) || config.port < 1 || config.port > 65535) throw new Error('PORT must be an integer between 1 and 65535');
try { new Intl.DateTimeFormat('en', { timeZone: config.tz }); } catch { throw new Error(`Invalid TIMEZONE: ${config.tz}`); }
for (const [k, v] of [['QUIET_START', config.quietStart], ['QUIET_END', config.quietEnd]])
  if (!Number.isInteger(v) || v < 0 || v > 23) throw new Error(`${k} must be an hour between 0 and 23`);
if (!Number.isInteger(config.maxPerHour) || config.maxPerHour < 1) throw new Error('MAX_PROACTIVE_PER_HOUR must be a positive integer');
if (config.apiUrl && !config.accountId) console.warn('MITHENGA_ACCOUNT_ID is not set; outbound sends will likely be rejected.');
if (config.apiUrl && !config.apiKey) console.warn('MITHENGA_API_KEY is not set; outbound sends will be rejected.');
