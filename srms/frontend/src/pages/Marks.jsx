import { useState } from 'react';
import { api, windowStatus } from '../api';
import CoursePicker from './CoursePicker.jsx';

const cols = [
  ['attendance', 'Attendance (10)', 10],
  ['class_eval', 'Class Eval (10)', 10],
  ['tt1', 'TT 1 (20)', 20],
  ['tt2', 'TT 2 (20)', 20],
  ['final_exam', 'Final (60)', 60],
];
const num = (v) => (v === '' || v === null || v === undefined ? 0 : Number(v));

export default function Marks() {
  const [courseId, setCourseId] = useState('');
  const [rows, setRows] = useState([]);
  const [win, setWin] = useState(null);
  const [msg, setMsg] = useState('');

  const pick = (id) => {
    setCourseId(id); setMsg(''); setWin(null);
    if (!id) return setRows([]);
    api(`/marks/course/${id}`)
      .then((d) => { setRows(d.rows); setWin(d.window); })
      .catch((e) => setMsg(e.message));
  };
  const set = (i, k, v) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));

  // server sends { set, open, start, end }; reuse the banner helper
  const status = win && (win.set
    ? windowStatus({ start_at: win.start, end_at: win.end }, 'Mark submission')
    : { open: false, text: 'Mark submission timeline has not been set for this semester.' });
  const open = !!status?.open;

  const save = async () => {
    try { await api(`/marks/course/${courseId}`, { method: 'PUT', body: { rows } }); setMsg('Saved.'); }
    catch (e) { setMsg(e.message); }
  };

  return (
    <>
      <h2>Marks entry</h2>
      <CoursePicker onPick={pick} />
      {status && <p className={open ? 'muted' : 'err'}>{status.text}{!open && ' Marks are read-only.'}</p>}
      {msg && <p className={msg === 'Saved.' ? 'muted' : 'err'}>{msg}</p>}
      {courseId && (
        <>
          <table>
            <thead><tr><th>Roll</th><th>Name</th>{cols.map((c) => <th key={c[0]}>{c[1]}</th>)}<th>TT final (avg)</th><th>Total</th></tr></thead>
            <tbody>
              {rows.map((r, i) => {
                const tt = (num(r.tt1) + num(r.tt2)) / 2;
                const total = num(r.attendance) + num(r.class_eval) + tt + num(r.final_exam);
                return (
                  <tr key={r.student_id}>
                    <td>{r.roll}</td><td>{r.name}</td>
                    {cols.map(([k, , max]) => (
                      <td key={k}><input className="mark" type="number" min="0" max={max} step="0.25" disabled={!open} value={r[k] ?? ''} onChange={(e) => set(i, k, e.target.value)} /></td>
                    ))}
                    <td>{tt.toFixed(2)}</td><td><b>{total.toFixed(2)}</b></td>
                  </tr>
                );
              })}
              {!rows.length && <tr><td colSpan="9" className="muted">No registered students.</td></tr>}
            </tbody>
          </table>
          <button onClick={save} disabled={!open}>Save marks</button>
        </>
      )}
    </>
  );
}
