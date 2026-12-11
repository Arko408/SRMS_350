import { pool } from '../db.js';

// kind: 'registration' | 'marks'. Times are stored in UTC.
export async function getWindow(kind, semester) {
  const [[w]] = await pool.query(
    'SELECT start_at, end_at FROM schedule_windows WHERE kind = ? AND semester = ?', [kind, semester]);
  if (!w) return { set: false, open: false };
  const now = new Date();
  return { set: true, open: now >= w.start_at && now <= w.end_at, start: w.start_at, end: w.end_at };
}
