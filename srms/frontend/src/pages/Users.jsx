import { Fragment, useEffect, useState } from 'react';
import { api } from '../api';

function Section({ role, label }) {
  const [list, setList] = useState([]);
  const [f, setF] = useState({ username: '', password: '', name: '', roll: '' });
  const [msg, setMsg] = useState('');
  const [resetId, setResetId] = useState(null);
  const [resetPassword, setResetPassword] = useState('');
  const [issued, setIssued] = useState(null);
  const load = () => api(`/users/${role}`).then(setList);
  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault();
    try { await api(`/users/${role}`, { method: 'POST', body: f }); setF({ username: '', password: '', name: '', roll: '' }); setMsg(''); load(); }
    catch (x) { setMsg(x.message); }
  };
  const del = async (id) => { if (confirm('Delete this user?')) { await api(`/users/${role}/${id}`, { method: 'DELETE' }); load(); } };
  const reset = async (e, u) => {
    e.preventDefault();
    try {
      await api(`/users/${role}/${u.id}/password`, { method: 'PUT', body: { password: resetPassword } });
      setIssued({ id: u.id, password: resetPassword, username: u.username });
      setResetId(null);
      setResetPassword('');
    } catch (x) { setMsg(x.message); }
  };

  return (
    <div className="card">
      <h3>{label}</h3>
      <form onSubmit={add} className="inline">
        {role === 'students' && <input placeholder="Roll" value={f.roll} onChange={(e) => setF({ ...f, roll: e.target.value })} />}
        <input placeholder="Full name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <input placeholder="Username" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} />
        <input placeholder="Password (12+ characters)" type="password" minLength="12" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <button type="submit">Add</button>
      </form>
      {msg && <p className="err">{msg}</p>}
      {issued && <p className="tag ok">Password updated for {issued.username}. Share this temporary password securely: <strong>{issued.password}</strong> <button type="button" onClick={() => setIssued(null)}>Hide</button></p>}
      <table>
        <thead><tr><th>{role === 'students' ? 'Roll' : 'ID'}</th><th>Name</th><th>Username</th><th>Account</th></tr></thead>
        <tbody>
          {list.map((u) => (
            <Fragment key={u.id}>
              <tr><td>{u.roll || u.id}</td><td>{u.name}</td><td>{u.username}</td><td>
                <button type="button" onClick={() => { setMsg(''); setIssued(null); setResetId(resetId === u.id ? null : u.id); setResetPassword(''); }}>Reset password</button>{' '}
                <button type="button" onClick={() => del(u.id)}>Delete</button>
              </td></tr>
              {resetId === u.id && <tr key={`${u.id}-reset`}><td colSpan="4"><form className="row" onSubmit={(e) => reset(e, u)}>
                <label>New temporary password <input type="password" minLength="8" autoComplete="new-password" value={resetPassword} onChange={(e) => setResetPassword(e.target.value)} required /></label>
                <button type="submit">Save password</button>
                <button type="button" onClick={() => { setResetId(null); setResetPassword(''); }}>Cancel</button>
              </form></td></tr>}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Users() {
  return (<><h2>Users</h2><div className="cols"><Section role="teachers" label="Teachers" /><Section role="students" label="Students" /></div></>);
}
