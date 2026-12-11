import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../db.js';
import { auth } from '../middleware.js';
import { forwardRouteErrors } from '../utils/asyncRoutes.js';

const router = Router();
const attempts = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;

function loginThrottle(req, res, next) {
  const now = Date.now();
  const key = req.ip;
  let entry = attempts.get(key);
  if (!entry || now - entry.startedAt >= WINDOW_MS) {
    entry = { startedAt: now, count: 0 };
    attempts.set(key, entry);
  }
  if (entry.count >= MAX_ATTEMPTS) {
    res.setHeader('Retry-After', Math.ceil((WINDOW_MS - (now - entry.startedAt)) / 1000));
    return res.status(429).json({ error: 'Too many login attempts. Please try again later.' });
  }
  entry.count += 1;
  next();
}

const pruneTimer = setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of attempts) if (now - entry.startedAt >= WINDOW_MS) attempts.delete(key);
}, WINDOW_MS);
pruneTimer.unref();

async function profile(user) {
  if (user.role === 'teacher') {
    const [[t]] = await pool.query('SELECT name FROM teachers WHERE user_id = ?', [user.id]);
    return { name: t?.name };
  }
  if (user.role === 'student') {
    const [[s]] = await pool.query('SELECT name, roll FROM students WHERE user_id = ?', [user.id]);
    return { name: s?.name, roll: s?.roll };
  }
  return { name: 'Administrator' };
}

router.post('/login', loginThrottle, async (req, res) => {
  const { username, password } = req.body || {};
  if (typeof username !== 'string' || typeof password !== 'string' || username.length > 50 || password.length > 200)
    return res.status(400).json({ error: 'Enter a valid username and password' });
  const [[u]] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
  if (!u || !(await bcrypt.compare(password || '', u.password_hash)))
    return res.status(401).json({ error: 'Wrong username or password' });
  const token = jwt.sign({ id: u.id, role: u.role }, process.env.JWT_SECRET, { expiresIn: '1d' });
  res.json({ token, user: { id: u.id, username: u.username, role: u.role, ...(await profile(u)) } });
});

router.get('/me', auth, async (req, res) => {
  const [[u]] = await pool.query('SELECT id, username, role FROM users WHERE id = ?', [req.user.id]);
  res.json({ ...u, ...(await profile(u)) });
});

export default forwardRouteErrors(router);
