import { config } from './config.js';

// "YYYY-MM-DDTHH:mm" in the configured zone
export const local = (d = new Date()) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: config.tz, dateStyle: 'short', timeStyle: 'short' })
    .format(d).replace(' ', 'T');

// Local wall time -> UTC ISO string; null if invalid
export function toUtc(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(s)) return null;
  const guess = new Date(s + 'Z');
  if (Number.isNaN(guess.getTime())) return null;
  const offset = new Date(local(guess) + 'Z') - guess;
  return new Date(guess - offset).toISOString();
}
