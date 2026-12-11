import { useEffect, useState } from 'react';
import { api, semLabel } from '../api';
import SemesterSelect from './SemesterSelect.jsx';

export default function SemesterTabulation() {
  const [semester, setSemester] = useState('1');
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    setData(null); setErr('');
    api(`/tabulation/semester/${semester}`).then(setData).catch((e) => setErr(e.message));
  }, [semester]);

  return (
    <>
      <h2 className="no-print">Semester tabulation sheet</h2>
      <div className="row no-print">
        <SemesterSelect value={semester} onChange={setSemester} />
        {data && <button onClick={() => window.print()}>Print</button>}
      </div>
      {err && <p className="err">{err}</p>}
      {data && (
        <div className="sheet">
          <h3 style={{ textAlign: 'center', margin: 0 }}>Shahjalal University of Science and Technology, Sylhet</h3>
          <p style={{ textAlign: 'center', margin: '2px 0' }}>
            Department of Software Engineering — Tabulation Sheet — {semLabel(data.semester)}
          </p>
          <table>
            <thead>
              <tr>
                <th>SL</th><th>Roll</th><th>Name</th>
                {data.courses.map((c) => <th key={c.id}>{c.code}<br /><small>({Number(c.credit)} cr)</small></th>)}
                <th>GPA</th><th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {data.students.map((s, i) => (
                <tr key={s.roll}>
                  <td>{i + 1}</td><td>{s.roll}</td><td style={{ textAlign: 'left' }}>{s.name}</td>
                  {data.courses.map((c) => {
                    const cell = s.cells[c.id];
                    return <td key={c.id}>{cell === undefined ? '' : cell === null ? '—' : cell.letter}</td>;
                  })}
                  <td><b>{s.gpa === null ? '—' : s.gpa.toFixed(2)}</b></td>
                  <td>{s.pending ? 'Incomplete' : s.failed ? `Failed in ${s.failed}` : 'Passed'}</td>
                </tr>
              ))}
              {!data.students.length && <tr><td colSpan={data.courses.length + 5} className="muted">No registered students in this semester.</td></tr>}
            </tbody>
          </table>
          <p className="muted">— means marks not yet submitted; blank means not registered in that course. GPA counts only courses with a final result.</p>
          <div className="sign"><span>Prepared by</span><span>Exam Committee Chairman</span></div>
        </div>
      )}
    </>
  );
}
