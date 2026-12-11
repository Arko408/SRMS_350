import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';

export default function Assign() {
  const { id } = useParams();
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);
  const [tSel, setTSel] = useState(new Set());
  const [sSel, setSSel] = useState(new Set());
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    Promise.all([api('/users/teachers'), api('/users/students'), api(`/courses/${id}/assignments`)])
      .then(([t, s, a]) => { setTeachers(t); setStudents(s); setTSel(new Set(a.teacherIds)); setSSel(new Set(a.studentIds)); })
      .catch((e) => setMsg(e.message));
  }, [id]);

  const toggle = (set, setSet, v) => { const n = new Set(set); n.has(v) ? n.delete(v) : n.add(v); setSet(n); };

  const save = async () => {
    try {
      await api(`/courses/${id}/teachers`, { method: 'PUT', body: { ids: [...tSel] } });
      await api(`/courses/${id}/students`, { method: 'PUT', body: { ids: [...sSel] } });
      setMsg('Saved.');
    } catch (e) { setMsg(e.message); }
  };

  const shown = students.filter((s) => (s.roll + s.name).toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <p><Link to="/">← Back to courses</Link></p>
      <h2>Assign teachers & students</h2>
      <div className="cols">
        <div className="card">
          <h3>Teachers</h3>
          {teachers.map((t) => (
            <label key={t.id} className="check"><input type="checkbox" checked={tSel.has(t.id)} onChange={() => toggle(tSel, setTSel, t.id)} /> {t.name}</label>
          ))}
          {!teachers.length && <p className="muted">No teachers yet. Add them from Users.</p>}
        </div>
        <div className="card">
          <h3>Registered students ({sSel.size})</h3>
          <input placeholder="Search roll or name" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="scroll">
            {shown.map((s) => (
              <label key={s.id} className="check"><input type="checkbox" checked={sSel.has(s.id)} onChange={() => toggle(sSel, setSSel, s.id)} /> {s.roll} — {s.name}</label>
            ))}
          </div>
        </div>
      </div>
      <button onClick={save}>Save assignments</button> <span className="muted">{msg}</span>
    </>
  );
}
