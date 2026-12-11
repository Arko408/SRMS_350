import { useState } from 'react';
import { api, semLabel } from '../api';
import CoursePicker from './CoursePicker.jsx';

const f = (v) => (v === null || v === undefined ? '' : Number(v));

export default function Tabulation() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');

  const pick = (id) => {
    setErr(''); setData(null);
    if (id) api(`/tabulation/${id}`).then(setData).catch((e) => setErr(e.message));
  };

  return (
    <>
      <h2 className="no-print">Tabulation sheet</h2>
      <CoursePicker onPick={pick} />
      {err && <p className="err">{err}</p>}
      {data && (
        <>
          <button className="no-print" onClick={() => window.print()}>Print</button>
          <div className="sheet">
            <h3 style={{ textAlign: 'center', margin: 0 }}>Shahjalal University of Science and Technology, Sylhet</h3>
            <p style={{ textAlign: 'center', margin: '2px 0' }}>Department of Software Engineering — Tabulation Sheet</p>
            <p>
              <b>Course:</b> {data.course.code} — {data.course.title} ({Number(data.course.credit)} credit, {data.course.type})
              {' · '}<b>{semLabel(data.course.semester)}</b><br />
              <b>Teacher(s):</b> {data.teachers.join(', ') || '—'}
            </p>
            <table>
              <thead>
                <tr>
                  <th>SL</th><th>Roll</th><th>Name</th><th>Attendance<br />(10)</th><th>Class Eval<br />(10)</th>
                  <th>TT 1<br />(20)</th><th>TT 2<br />(20)</th><th>TT Final<br />(avg, 20)</th><th>Final<br />(60)</th>
                  <th>Total<br />(100)</th><th>Grade</th><th>GP</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r, i) => (
                  <tr key={r.roll}>
                    <td>{i + 1}</td><td>{r.roll}</td><td style={{ textAlign: 'left' }}>{r.name}</td>
                    <td>{f(r.attendance)}</td><td>{f(r.class_eval)}</td><td>{f(r.tt1)}</td><td>{f(r.tt2)}</td>
                    <td>{r.tt.toFixed(2)}</td><td>{f(r.final_exam)}</td><td><b>{r.total.toFixed(2)}</b></td>
                    <td>{r.letter}</td><td>{r.point.toFixed(2)}</td>
                  </tr>
                ))}
                {!data.rows.length && <tr><td colSpan="12" className="muted">No registered students.</td></tr>}
              </tbody>
            </table>
            <div className="sign"><span>Course Teacher</span><span>Exam Committee Chairman</span></div>
          </div>
        </>
      )}
    </>
  );
}
