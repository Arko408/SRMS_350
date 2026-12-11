import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { pool } from '../db.js';
import { auth, allow } from '../middleware.js';
import { forwardRouteErrors } from '../utils/asyncRoutes.js';

const router = Router();
router.use(auth, allow('admin'));

router.get('/teachers', async (_req, res) => {
  const [rows] = await pool.query(
    'SELECT t.id, t.name, u.username FROM teachers t JOIN users u ON u.id = t.user_id ORDER BY t.name');
  res.json(rows);
});

router.get('/students', async (_req, res) => {
  const [rows] = await pool.query(
    'SELECT s.id, s.roll, s.name, u.username FROM students s JOIN users u ON u.id = s.user_id ORDER BY s.roll');
  res.json(rows);
});

async function createUser(role, { username, password, name, roll }, res) {
  if (typeof username !== 'string' || username.trim().length < 3 || username.length > 50 ||
      typeof password !== 'string' || password.length < 12 || password.length > 200 ||
      typeof name !== 'string' || !name.trim() || name.length > 100 ||
      (role === 'student' && (typeof roll !== 'string' || !roll.trim() || roll.length > 30)))
    return res.status(400).json({ error: 'Missing fields' });
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const hash = await bcrypt.hash(password, 10);
    const [u] = await conn.query('INSERT INTO users (username, password_hash, role) VALUES (?,?,?)', [username, hash, role]);
    if (role === 'teacher') await conn.query('INSERT INTO teachers (user_id, name) VALUES (?,?)', [u.insertId, name]);
    else await conn.query('INSERT INTO students (user_id, roll, name) VALUES (?,?,?)', [u.insertId, roll, name]);
    await conn.commit();
    res.status(201).json({ ok: true });
  } catch (e) {
    await conn.rollback();
    if (e.code === 'ER_DUP_ENTRY') return res.status(400).json({ error: 'Username or roll already exists' });
    throw e;
  } finally {
    conn.release();
  }
}

router.post('/teachers', (req, res) => createUser('teacher', req.body, res));
router.post('/students', (req, res) => createUser('student', req.body, res));

router.put('/:role(teachers|students)/:id/password', async (req, res) => {
  const { password } = req.body || {};
  if (typeof password !== 'string' || password.length < 12 || password.length > 200)
    return res.status(400).json({ error: 'Password must be 12 to 200 characters' });

  const table = req.params.role;
  const [[row]] = await pool.query(`SELECT user_id FROM ${table} WHERE id = ?`, [req.params.id]);
  if (!row) return res.status(404).json({ error: 'User not found' });

  const hash = await bcrypt.hash(password, 10);
  await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [hash, row.user_id]);
  res.json({ ok: true });
});

router.delete('/:role(teachers|students)/:id', async (req, res) => {
  const table = req.params.role;
  const [[row]] = await pool.query(`SELECT user_id FROM ${table} WHERE id = ?`, [req.params.id]);
  if (row) await pool.query('DELETE FROM users WHERE id = ?', [row.user_id]);
  res.json({ ok: true });
});

export default forwardRouteErrors(router);
