// Seeds the contacts whitelist from a JSON file.
// Usage: node scripts/seed-contacts.mjs [path/to/contacts.json]
// JSON shape: [{"name":"John","number":"265888777666"}, ...]
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

const dbPath = process.env.DATABASE_PATH || './milo.sqlite';
const seedPath = process.argv[2] || './contacts.json';

const list = JSON.parse(readFileSync(seedPath, 'utf8'));
if (!Array.isArray(list)) throw new Error(`${seedPath} must be a JSON array of {"name","number"}`);

const db = new DatabaseSync(dbPath);
db.exec(`
CREATE TABLE IF NOT EXISTS contacts(id INTEGER PRIMARY KEY, name TEXT NOT NULL, number TEXT NOT NULL UNIQUE);
CREATE UNIQUE INDEX IF NOT EXISTS contacts_name ON contacts(lower(name));
`);
// Same schema contract as src/db.js: digits-only numbers, unique by name and by number.
const clean = n => String(n).replace(/\D/g, '');
let kept = 0;
for (const c of list) {
  const name = String(c?.name || '').trim();
  const number = clean(c?.number || '');
  if (!name || /\s/.test(name) || number.length < 7 || number.length > 15) {
    console.warn(`skipped (need single-word name and 7-15 digit number): ${JSON.stringify(c)}`);
    continue;
  }
  // Re-seeding replaces rows with the same name or number instead of duplicating them.
  db.prepare('DELETE FROM contacts WHERE lower(name)=lower(?) OR number=?').run(name, number);
  db.prepare('INSERT INTO contacts(name,number) VALUES(?,?)').run(name, number);
  kept++;
  console.log(`seeded ${name} -> ${number}`);
}
console.log(`done: ${kept} contact(s) in ${dbPath}`);
