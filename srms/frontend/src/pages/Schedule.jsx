import { useEffect, useState } from 'react';
import { api, semLabel } from '../api';

const pad = (n) => String(n).padStart(2, '0');
const toLocal = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

function Row({ kind, semester, win, reload }) {
  const [start, setStart] = useState(toLocal(win?.start_at));
  const [end, setEnd] = useState(toLocal(win?.end_at));
  const [msg, setMsg] = useState('');

  const save = async () => {
    try {
      await api(`/windows/${kind}/${semester}`, { method: 'PUT', body: { start: new Date(start).toISOString(), end: new Date(end).toISOString() } });
      setMsg('Saved'); reload();
    } catch (e) { setMsg(e.message); }
  };
  const clear = async () => { await api(`/windows/${kind}/${semester}`, { method: 'DELETE' }); reload(); };

  const now = Date.now();
  const state = !win ? 'Not set' : now < new Date(win.start_at) ? 'Upcoming' : now > new Date(win.end_at) ? 'Closed' : 'Open';

  return (
    <tr>
      <td>{semLabel(semester)}</td>
      <td><input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} /></td>
      <td><input type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} /></td>
      <td><span className={state === 'Open' ? 'tag ok' : 'tag no'}>{state}</span></td>
      <td>
        <button disabled={!start || !end} onClick={save}>Save</button>{' '}
        {win && <button onClick={clear}>Clear</button>} <span className="muted">{msg}</span>
      </td>
    </tr>
  );
}

function Table({ kind, title, windows, reload }) {
  return (
    <div className="card">
      <h3>{title}</h3>
      <table>
        <thead><tr><th>Semester</th><th>Starts</th><th>Ends</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => {
            const win = windows.find((w) => w.kind === kind && w.semester === s);
            return <Row key={`${s}-${win?.start_at}-${win?.end_at}`} kind={kind} semester={s} win={win} reload={reload} />;
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function Schedule() {
  const [windows, setWindows] = useState([]);
  const reload = () => api('/windows').then(setWindows);
  useEffect(() => { reload(); }, []);
  return (
    <>
      <h2>Schedule</h2>
      <p className="muted">Times are in your local time zone. Outside these timelines students cannot register and teachers cannot submit marks.</p>
      <Table kind="registration" title="Course registration (students)" windows={windows} reload={reload} />
      <Table kind="marks" title="Mark submission (teachers)" windows={windows} reload={reload} />
    </>
  );
}
