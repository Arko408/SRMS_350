import { Router } from 'express';
import { pool } from '../db.js';
import { auth, allow } from '../middleware.js';
import { forwardRouteErrors } from '../utils/asyncRoutes.js';

const router = Router();
router.use(auth);

// Role-aware course list for a chosen semester (1-8).
//  admin   -> every course of the semester
//  teacher -> only courses assigned to that teacher
//  student -> every course of the semester, flagged registered / unregistered
router.get('/', async (req, res) => {
  const sem = req.query.semester ? Number(req.query.semester) : null;
  const { role, id: userId } = req.user;
  const params = [];
  let sql;

  const teacherNames = `(SELECT GROUP_CONCAT(t.name SEPARATOR ', ') FROM teacher_courses tc
                         JOIN teachers t ON t.id = tc.teacher_id WHERE tc.course_id = c.id) AS teachers`;

  if (role === 'student') {
    sql = `SELECT c.*, ${teacherNames}, (r.course_id IS NOT NULL) AS registered
           FROM courses c
           LEFT JOIN registrations r ON r.course_id = c.id
             AND r.student_id = (SELECT id FROM students WHERE user_id = ?)`;
    params.push(userId);
  } else if (role === 'teacher') {
    sql = `SELECT c.*, ${teacherNames} FROM courses c
           JOIN teacher_courses tc ON tc.course_id = c.id
           JOIN teachers t ON t.id = tc.teacher_id AND t.user_id = ?`;
    params.push(userId);
  } else {
    sql = `SELECT c.*, ${teacherNames} FROM courses c`;
  }
  if (sem) { sql += ' WHERE c.semester = ?'; params.push(sem); }
  sql += ' ORDER BY c.semester, c.code';

  const [rows] = await pool.query(sql, params);
  res.json(rows.map((r) => ({ ...r, registered: r.registered === undefined ? undefined : !!r.registered })));
});

const valid = (b) =>
  b && typeof b.code === 'string' && b.code.trim().length > 0 && b.code.length <= 20 &&
  typeof b.title === 'string' && b.title.trim().length > 0 && b.title.length <= 150 &&
  Number.isFinite(Number(b.credit)) && Number(b.credit) > 0 && Number(b.credit) <= 99.9 &&
  ['theory', 'lab'].includes(b.type) && Number.isInteger(Number(b.semester)) &&
  Number(b.semester) >= 1 && Number(b.semester) <= 8;

router.post('/', allow('admin'), async (req, res) => {
  if (!valid(req.body)) return res.status(400).json({ error: 'Invalid course data' });
  const { code, title, credit, type, semester } = req.body;
  try {
    const [r] = await pool.query('INSERT INTO courses (code, title, credit, type, semester) VALUES (?,?,?,?,?)',
      [code, title, credit, type, semester]);
    res.status(201).json({ id: r.insertId });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(400).json({ error: 'Course code already exists' });
    throw e;
  }
});

router.put('/:id', allow('admin'), async (req, res) => {
  if (!valid(req.body)) return res.status(400).json({ error: 'Invalid course data' });
  const { code, title, credit, type, semester } = req.body;
  await pool.query('UPDATE courses SET code=?, title=?, credit=?, type=?, semester=? WHERE id=?',
    [code, title, credit, type, semester, req.params.id]);
  res.json({ ok: true });
});

router.delete('/:id', allow('admin'), async (req, res) => {
  await pool.query('DELETE FROM courses WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

// ---- admin: teacher & student assignment for one course ----
router.get('/:id/assignments', allow('admin'), async (req, res) => {
  const [t] = await pool.query('SELECT teacher_id FROM teacher_courses WHERE course_id = ?', [req.params.id]);
  const [s] = await pool.query('SELECT student_id FROM registrations WHERE course_id = ?', [req.params.id]);
  res.json({ teacherIds: t.map((x) => x.teacher_id), studentIds: s.map((x) => x.student_id) });
});

async function replaceLinks(table, col, courseId, ids) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query(`DELETE FROM ${table} WHERE course_id = ?`, [courseId]);
    if (ids.length) await conn.query(`INSERT INTO ${table} (${col}, course_id) VALUES ?`, [ids.map((i) => [i, courseId])]);
    await conn.commit();
  } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
}

router.put('/:id/teachers', allow('admin'), async (req, res) => {
  await replaceLinks('teacher_courses', 'teacher_id', req.params.id, req.body.ids || []);
  res.json({ ok: true });
});

router.put('/:id/students', allow('admin'), async (req, res) => {
  await replaceLinks('registrations', 'student_id', req.params.id, req.body.ids || []);
  res.json({ ok: true });
});

export default forwardRouteErrors(router);
