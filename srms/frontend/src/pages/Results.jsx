import { useEffect, useState } from 'react';
import { api, semLabel } from '../api';

export default function Results() {
  const [allRows, setAllRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/marks/me')
      .then(setAllRows)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const published = allRows.filter((row) => row.published);
  const totalCredits = published.reduce((sum, row) => sum + Number(row.credit), 0);
  const totalPoints = published.reduce((sum, row) => sum + row.point * Number(row.credit), 0);
  const cgpa = totalCredits ? totalPoints / totalCredits : null;

  const semesters = Array.from({ length: 8 }, (_, i) => i + 1)
    .map((semester) => {
      const rows = allRows.filter((row) => Number(row.semester) === semester);
      const graded = rows.filter((row) => row.published);
      const credits = graded.reduce((sum, row) => sum + Number(row.credit), 0);
      const points = graded.reduce((sum, row) => sum + row.point * Number(row.credit), 0);
      return { semester, rows, gpa: credits ? points / credits : null };
    })
    .filter((semester) => semester.rows.length > 0);

  return (
    <div className="results-page">
      <header className="page-heading">
        <div>
          <span className="eyebrow">ACADEMIC RECORD</span>
          <h2>My results</h2>
          <p>Your cumulative progress and registered semester results.</p>
        </div>
      </header>

      <section className="cgpa-banner" aria-live="polite">
        <span>CGPA</span>
        <strong>{loading ? 'Loading…' : cgpa === null ? '—' : cgpa.toFixed(2)}</strong>
        {!loading && totalCredits > 0 && <small>{totalCredits} completed credits</small>}
      </section>

      {error && <p className="err">{error}</p>}
      {!loading && !error && semesters.length === 0 && (
        <section className="result-section empty-results">
          <h3>No registered semesters yet</h3>
          <p className="muted">Your semester results will appear here after you register for courses.</p>
        </section>
      )}

      {semesters.map(({ semester, rows, gpa }) => (
        <section className="result-section semester-result" key={semester}>
          <div className="semester-result-heading">
            <h3>{semLabel(semester)} result</h3>
            <div className="semester-gpa">
              <span>Semester GPA</span>
              <strong>{gpa === null ? 'Pending' : gpa.toFixed(2)}</strong>
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Code</th><th>Course title</th><th>Credit</th><th>Total</th><th>Grade</th><th>GP</th></tr></thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.code}>
                    <td>{row.code}</td><td>{row.title}</td><td>{Number(row.credit)}</td>
                    {row.published
                      ? <><td>{row.total.toFixed(2)}</td><td>{row.letter}</td><td>{row.point.toFixed(2)}</td></>
                      : <td colSpan="3" className="muted">Result not published</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
