import jwt from 'jsonwebtoken';
import { pool } from './db.js';

export function auth(req, res, next) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Not logged in' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export const allow = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'Forbidden' });

// teacher may only touch courses assigned to them; admin may touch all
export async function canAccessCourse(user, courseId) {
  if (user.role === 'admin') return true;
  if (user.role !== 'teacher') return false;
  const [rows] = await pool.query(
    `SELECT 1 FROM teacher_courses tc JOIN teachers t ON t.id = tc.teacher_id
     WHERE t.user_id = ? AND tc.course_id = ?`, [user.id, courseId]);
  return rows.length > 0;
}
