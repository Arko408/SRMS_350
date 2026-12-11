import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, semLabel, windowStatus } from '../api';
import { useAuth } from '../auth.jsx';
import SemesterSelect from './SemesterSelect.jsx';

const empty = { code: '', title: '', credit: 3, type: 'theory', semester: 1 };

export default function Courses() {
  const { user } = useAuth();
  const isStudent = user.role === 'student';
  const [semester, setSemester] = useState('1');
  const [courses, setCourses] = useState([]);
  const [windows, setWindows] = useState([]);
  const [sel, setSel] = useState(new Set());
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState('');
  const [ok, setOk] = useState('');

  const load = () => api(`/courses?semester=${semester}`).then((c) => {
    setCourses(c);
    setSel(new Set(c.filter((x) => x.registered).map((x) => x.id)));
  }).catch((e) => setMsg(e.message));
  useEffect(() => { load(); setOk(''); setMsg(''); }, [semester]);
  useEffect(() => { if (isStudent) api('/windows').then(setWindows); }, []);

  const status = windowStatus(windows.find((w) => w.kind === 'registration' && w.semester === Number(semester)), 'Course registration');

  const toggle = (id) => { const n = new Set(sel); n.has(id) ? n.delete(id) : n.add(id); setSel(n); };
  const saveReg = async () => {
    try {
      await api(`/registration/${semester}`, { method: 'PUT', body: { courseIds: [...sel] } });
      setMsg(''); setOk('Registration saved.'); load();
    } catch (e) { setOk(''); setMsg(e.message); }
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      await api(editId ? `/courses/${editId}` : '/courses', { method: editId ? 'PUT' : 'POST', body: form });
      setForm({ ...empty, semester }); setEditId(null); setMsg(''); load();
    } catch (x) { setMsg(x.message); }
  };
  const remove = async (id) => {
    if (!confirm('Delete this course? Its assignments and marks will be removed too.')) return;
    await api(`/courses/${id}`, { method: 'DELETE' }); load();
  };

  const fee = courses.filter((c) => sel.has(c.id))
    .reduce((s, c) => s + Number(c.credit) * (c.type === 'lab' ? 140 : 180), 0);

  const title = user.role === 'teacher' ? 'My assigned courses' : isStudent ? 'Courses' : 'All courses';

  return (
    <>
      <h2>{title} — {semLabel(semester)}</h2>
      <div className="row"><SemesterSelect value={semester} onChange={(v) => { setSemester(v); setForm({ ...empty, semester: v }); }} /></div>
      {isStudent && <p className={status.open ? 'muted' : 'err'}>{status.text}</p>}
      {msg && <p className="err">{msg}</p>}
      {ok && <p className="muted">{ok}</p>}

      <table>
        <thead>
          <tr>
            <th>Code</th><th>Title</th><th>Credit</th><th>Type</th>
            {user.role !== 'teacher' && <th>Teacher(s)</th>}
            {isStudent && <><th>Status</th><th>Register</th></>}
            {!isStudent && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {courses.map((c) => (
            <tr key={c.id}>
              <td>{c.code}</td><td>{c.title}</td><td>{Number(c.credit)}</td><td>{c.type}</td>
              {user.role !== 'teacher' && <td>{c.teachers || '—'}</td>}
              {isStudent && (
                <>
                  <td><span className={c.registered ? 'tag ok' : 'tag no'}>{c.registered ? 'Registered' : 'Unregistered'}</span></td>
                  <td><input type="checkbox" checked={sel.has(c.id)} disabled={!status.open} onChange={() => toggle(c.id)} /></td>
                </>
              )}
              {user.role === 'teacher' && <td><Link to={`/marks?course=${c.id}&semester=${semester}`}>Enter marks</Link>{' · '}<Link to={`/tabulation?course=${c.id}&semester=${semester}`}>Tabulation</Link></td>}
              {user.role === 'admin' && (
                <td>
                  <Link to={`/assign/${c.id}`}>Assign</Link>{' · '}
                  <a href="#" onClick={(e) => { e.preventDefault(); setEditId(c.id); setForm({ code: c.code, title: c.title, credit: Number(c.credit), type: c.type, semester: c.semester }); }}>Edit</a>{' · '}
                  <a href="#" onClick={(e) => { e.preventDefault(); remove(c.id); }}>Delete</a>
                </td>
              )}
            </tr>
          ))}
          {!courses.length && <tr><td colSpan="8" className="muted">No courses.</td></tr>}
        </tbody>
      </table>

      {isStudent && (
        <>
          <p className="muted">Fee for selected courses: <b>{fee} Tk</b> (180 Tk/theory credit, 140 Tk/lab credit)</p>
          <button disabled={!status.open || !courses.length} onClick={saveReg}>Save registration</button>{' '}
          <button disabled={!status.open || !courses.length} onClick={() => setSel(new Set(courses.map((c) => c.id)))}>Select all</button>
        </>
      )}

      {user.role === 'admin' && (
        <form onSubmit={save} className="card inline">
          <h3>{editId ? 'Edit course' : 'Add course'}</h3>
          <input placeholder="Code (SWE 131)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
          <input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <input type="number" step="0.5" min="0.5" style={{ width: 80 }} value={form.credit} onChange={(e) => setForm({ ...form, credit: e.target.value })} />
          <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            <option value="theory">theory</option><option value="lab">lab</option>
          </select>
          <SemesterSelect value={form.semester} onChange={(v) => setForm({ ...form, semester: v })} />
          <button type="submit">{editId ? 'Update' : 'Add'}</button>
          {editId && <button type="button" onClick={() => { setEditId(null); setForm({ ...empty, semester }); }}>Cancel</button>}
        </form>
      )}
    </>
  );
}
