import bcrypt from 'bcryptjs';
import { pool } from './db.js';

if (process.env.NODE_ENV === 'production' || process.env.ENABLE_DEMO_SEED !== 'true') {
  throw new Error('Demo seed is disabled. Set ENABLE_DEMO_SEED=true only in a disposable local database.');
}
if (!process.env.DEMO_PASSWORD || process.env.DEMO_PASSWORD.length < 12) {
  throw new Error('Set DEMO_PASSWORD to a local only password of at least 12 characters.');
}

const hash = await bcrypt.hash(process.env.DEMO_PASSWORD, 12);
const mk = async (username, role) => {
  const [r] = await pool.query(
    'INSERT INTO users (username, password_hash, role) VALUES (?,?,?) ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id)',
    [username, hash, role]);
  return r.insertId;
};

await mk('admin', 'admin');
const t1 = await mk('teacher1', 'teacher');
await pool.query('INSERT IGNORE INTO teachers (user_id, name) VALUES (?,?)', [t1, 'Demo Teacher']);
const s1 = await mk('student1', 'student');
await pool.query('INSERT IGNORE INTO students (user_id, roll, name) VALUES (?,?,?)', [s1, '2022831001', 'Demo Student']);

const courses = [
  ['SWE 131', 'Structured Programming', 3, 'theory', 1],
  ['SWE 132', 'Structured Programming Lab', 1.5, 'lab', 1],
  ['SWE 133', 'Discrete Mathematics', 3, 'theory', 1],
  ['SWE 231', 'Data Structures', 3, 'theory', 3],
  ['SWE 232', 'Data Structures Lab', 1.5, 'lab', 3],
  ['SWE 331', 'Software Engineering', 3, 'theory', 5],
];
for (const c of courses)
  await pool.query('INSERT IGNORE INTO courses (code, title, credit, type, semester) VALUES (?,?,?,?,?)', c);

console.log('Demo data seeded. Usernames: admin / teacher1 / student1');
await pool.end();
