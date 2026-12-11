import { Router } from 'express';
import { pool } from '../db.js';
import { auth, allow } from '../middleware.js';
import { getWindow } from '../utils/windows.js';
import { forwardRouteErrors } from '../utils/asyncRoutes.js';

const router = Router();
router.use(auth, allow('student'));

// Student sets which courses of a semester they are registered in.
// Only allowed while the admin's registration timeline for that semester is open.
router.put('/:semester', async (req, res) => {
  const sem = Number(req.params.semester);
  if (!(sem >= 1 && sem <= 8)) return res.status(400).json({ error: 'Invalid semester' });

  const win = await getWindow('registration', sem);
  if (!win.set) return res.status(403).json({ error: 'Registration timeline is not set for this semester' });
  if (!win.open) return res.status(403).json({ error: 'Course registration is closed for this semester' });

  if (!Array.isArray(req.body?.courseIds) || req.body.courseIds.length > 100 ||
      req.body.courseIds.some((id) => !Number.isInteger(Number(id)) || Number(id) < 1)) {
    return res.status(400).json({ error: 'Course IDs must be a list of valid IDs' });
  }
  const ids = [...new Set(req.body.courseIds.map(Number))];
  const [semCourses] = await pool.query('SELECT id FROM courses WHERE semester = ?', [sem]);
  const allowed = new Set(semCourses.map((c) => c.id));
  if (!ids.every((i) => allowed.has(i))) return res.status(400).json({ error: 'Course does not belong to this semester' });

  const [[st]] = await pool.query('SELECT id FROM students WHERE user_id = ?', [req.user.id]);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    // drop unselected courses of this semester (never ones that already have a marks record)
    await conn.query(
      `DELETE r FROM registrations r JOIN courses c ON c.id = r.course_id
       WHERE r.student_id = ? AND c.semester = ? ${ids.length ? 'AND r.course_id NOT IN (?)' : ''}
         AND NOT EXISTS (SELECT 1 FROM marks m WHERE m.student_id = r.student_id AND m.course_id = r.course_id)`,
      ids.length ? [st.id, sem, ids] : [st.id, sem]);
    if (ids.length)
      await conn.query('INSERT IGNORE INTO registrations (student_id, course_id) VALUES ?', [ids.map((i) => [st.id, i])]);
    await conn.commit();
    res.json({ ok: true });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
});

export default forwardRouteErrors(router);
