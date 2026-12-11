import { Router } from 'express';
import { pool } from '../db.js';
import { auth, allow } from '../middleware.js';
import { forwardRouteErrors } from '../utils/asyncRoutes.js';

const router = Router();
router.use(auth);

router.get('/', async (_req, res) => {
  const [rows] = await pool.query('SELECT kind, semester, start_at, end_at FROM schedule_windows');
  res.json(rows);
});

const check = (req, res) => {
  const { kind, semester } = req.params;
  if (!['registration', 'marks'].includes(kind) || !(Number(semester) >= 1 && Number(semester) <= 8)) {
    res.status(400).json({ error: 'Invalid kind or semester' });
    return false;
  }
  return true;
};

router.put('/:kind/:semester', allow('admin'), async (req, res) => {
  if (!check(req, res)) return;
  const start = new Date(req.body.start), end = new Date(req.body.end);
  if (isNaN(start) || isNaN(end)) return res.status(400).json({ error: 'Start and end are required' });
  if (end <= start) return res.status(400).json({ error: 'End must be after start' });
  await pool.query(
    `INSERT INTO schedule_windows (kind, semester, start_at, end_at) VALUES (?,?,?,?)
     ON DUPLICATE KEY UPDATE start_at = VALUES(start_at), end_at = VALUES(end_at)`,
    [req.params.kind, req.params.semester, start, end]);
  res.json({ ok: true });
});

router.delete('/:kind/:semester', allow('admin'), async (req, res) => {
  if (!check(req, res)) return;
  await pool.query('DELETE FROM schedule_windows WHERE kind = ? AND semester = ?', [req.params.kind, req.params.semester]);
  res.json({ ok: true });
});

export default forwardRouteErrors(router);
