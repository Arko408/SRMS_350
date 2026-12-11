import { Router } from 'express';
import { pool } from '../db.js';
import { auth, allow, canAccessCourse } from '../middleware.js';
import { compute } from '../utils/grade.js';
import { forwardRouteErrors } from '../utils/asyncRoutes.js';

const router = Router();
router.use(auth);

// ADMIN: semester-wise sheet. Final grade per course only, no mark breakdown.
router.get('/semester/:sem', allow('admin'), async (req, res) => {
  const sem = Number(req.params.sem);
  if (!(sem >= 1 && sem <= 8)) return res.status(400).json({ error: 'Invalid semester' });

  const [courses] = await pool.query(
    'SELECT id, code, title, credit FROM courses WHERE semester = ? ORDER BY code', [sem]);
  const [regs] = await pool.query(
    `SELECT s.id AS student_id, s.roll, s.name, c.id AS course_id, c.credit,
            m.attendance, m.class_eval, m.tt1, m.tt2, m.final_exam
     FROM registrations r
     JOIN students s ON s.id = r.student_id
     JOIN courses c ON c.id = r.course_id AND c.semester = ?
     LEFT JOIN marks m ON m.student_id = r.student_id AND m.course_id = r.course_id
     ORDER BY s.roll`, [sem]);

  const byStudent = new Map();
  for (const r of regs) {
    if (!byStudent.has(r.student_id))
      byStudent.set(r.student_id, { roll: r.roll, name: r.name, cells: {}, pts: 0, cr: 0, pending: 0, failed: 0 });
    const s = byStudent.get(r.student_id);
    if (r.final_exam === null) { s.cells[r.course_id] = null; s.pending += 1; continue; }
    const g = compute(r);
    s.cells[r.course_id] = { letter: g.letter, point: g.point };
    s.pts += g.point * Number(r.credit);
    s.cr += Number(r.credit);
    if (g.letter === 'F') s.failed += 1;
  }
  const students = [...byStudent.values()].map(({ pts, cr, ...s }) => ({
    ...s, gpa: cr ? Math.round((pts / cr) * 100) / 100 : null,
  }));
  res.json({ semester: sem, courses, students });
});

// TEACHER: course-wise sheet with full marks, only for assigned courses
router.get('/:courseId', allow('teacher'), async (req, res) => {
  const { courseId } = req.params;
  if (!(await canAccessCourse(req.user, courseId))) return res.status(403).json({ error: 'Not your course' });
  const [[course]] = await pool.query('SELECT * FROM courses WHERE id = ?', [courseId]);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  const [teachers] = await pool.query(
    `SELECT t.name FROM teacher_courses tc JOIN teachers t ON t.id = tc.teacher_id WHERE tc.course_id = ?`, [courseId]);
  const [rows] = await pool.query(
    `SELECT s.roll, s.name, m.attendance, m.class_eval, m.tt1, m.tt2, m.final_exam
     FROM registrations r JOIN students s ON s.id = r.student_id
     LEFT JOIN marks m ON m.student_id = s.id AND m.course_id = r.course_id
     WHERE r.course_id = ? ORDER BY s.roll`, [courseId]);
  res.json({
    course,
    teachers: teachers.map((t) => t.name),
    rows: rows.map((r) => ({ ...r, ...compute(r) })),
  });
});

export default forwardRouteErrors(router);
