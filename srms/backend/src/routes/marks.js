import { Router } from 'express';
import { pool } from '../db.js';
import { auth, allow, canAccessCourse } from '../middleware.js';
import { compute, LIMITS } from '../utils/grade.js';
import { getWindow } from '../utils/windows.js';
import { forwardRouteErrors } from '../utils/asyncRoutes.js';

const router = Router();
router.use(auth);

const semesterOf = async (courseId) => {
  const [[c]] = await pool.query('SELECT semester FROM courses WHERE id = ?', [courseId]);
  return c?.semester;
};

// Teacher: marks sheet for an assigned course (registered students only) + submission window status
router.get('/course/:courseId', allow('teacher'), async (req, res) => {
  const { courseId } = req.params;
  if (!(await canAccessCourse(req.user, courseId))) return res.status(403).json({ error: 'Not your course' });
  const [rows] = await pool.query(
    `SELECT s.id AS student_id, s.roll, s.name, m.attendance, m.class_eval, m.tt1, m.tt2, m.final_exam
     FROM registrations r JOIN students s ON s.id = r.student_id
     LEFT JOIN marks m ON m.student_id = s.id AND m.course_id = r.course_id
     WHERE r.course_id = ? ORDER BY s.roll`, [courseId]);
  res.json({ rows, window: await getWindow('marks', await semesterOf(courseId)) });
});

router.put('/course/:courseId', allow('teacher'), async (req, res) => {
  const { courseId } = req.params;
  if (!(await canAccessCourse(req.user, courseId))) return res.status(403).json({ error: 'Not your course' });

  const win = await getWindow('marks', await semesterOf(courseId));
  if (!win.set) return res.status(403).json({ error: 'Mark submission timeline is not set for this semester' });
  if (!win.open) return res.status(403).json({ error: 'Mark submission is closed for this semester' });

  const rows = req.body.rows || [];
  for (const r of rows) {
    for (const [k, max] of Object.entries(LIMITS)) {
      const v = r[k];
      if (v === null || v === '' || v === undefined) continue;
      if (isNaN(Number(v)) || Number(v) < 0 || Number(v) > max)
        return res.status(400).json({ error: `${k} for ${r.roll || r.student_id} must be between 0 and ${max}` });
    }
  }
  const val = (v) => (v === '' || v === undefined ? null : v);
  for (const r of rows) {
    await pool.query(
      `INSERT INTO marks (student_id, course_id, attendance, class_eval, tt1, tt2, final_exam)
       SELECT ?,?,?,?,?,?,? FROM registrations WHERE student_id = ? AND course_id = ?
       ON DUPLICATE KEY UPDATE attendance=VALUES(attendance), class_eval=VALUES(class_eval),
         tt1=VALUES(tt1), tt2=VALUES(tt2), final_exam=VALUES(final_exam)`,
      [r.student_id, courseId, val(r.attendance), val(r.class_eval), val(r.tt1), val(r.tt2), val(r.final_exam),
       r.student_id, courseId]);
  }
  res.json({ ok: true });
});

// Student: own results for a semester (not a tabulation sheet)
router.get('/me', allow('student'), async (req, res) => {
  const sem = Number(req.query.semester) || null;
  const [rows] = await pool.query(
    `SELECT c.code, c.title, c.credit, c.semester, m.attendance, m.class_eval, m.tt1, m.tt2, m.final_exam
     FROM registrations r
     JOIN students s ON s.id = r.student_id AND s.user_id = ?
     JOIN courses c ON c.id = r.course_id
     LEFT JOIN marks m ON m.student_id = s.id AND m.course_id = c.id
     ${sem ? 'WHERE c.semester = ?' : ''} ORDER BY c.code`, sem ? [req.user.id, sem] : [req.user.id]);
  res.json(rows.map((r) => ({ ...r, ...compute(r), published: r.final_exam !== null })));
});

export default forwardRouteErrors(router);
