import { config } from './config.js';
import { all, get, run, now, log } from './db.js';
import { local } from './time.js';
import { send } from './mithenga.js';

const quiet = () => {
  const h = Number(local().slice(11, 13)), { quietStart: s, quietEnd: e } = config;
  return s > e ? h >= s || h < e : h >= s && h < e;
};

export async function tick() {
  if (get("SELECT value FROM settings WHERE key='paused'")?.value === '1') return;
  const t = now();
  const open = "status NOT IN ('completed','cancelled')";
  const due = [
    ...all(`SELECT *, 'reminded_at' AS flag, 'Reminder' AS label FROM tasks WHERE ${open} AND remind_at<=? AND reminded_at IS NULL`, t),
    ...all(`SELECT *, 'overdue_at' AS flag, 'Overdue' AS label FROM tasks WHERE ${open} AND due_at<=? AND overdue_at IS NULL AND reminded_at IS NOT NULL AND reminded_at<due_at`, t)
  ];
  for (const task of due) {
    if (quiet() && task.priority !== 'high') continue;
    const hourAgo = new Date(Date.now() - 3600000).toISOString();
    if (get('SELECT COUNT(*) AS n FROM messages WHERE proactive=1 AND at>?', hourAgo).n >= config.maxPerHour) return;
    const text = `${task.label}: ${task.title} (#${task.id})`;
    await send(text);
    run(`UPDATE tasks SET ${task.flag}=? WHERE id=?`, now(), task.id);
    log('assistant', text, 1);
  }
}
