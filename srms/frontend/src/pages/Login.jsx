import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function Login() {
  const { user, login } = useAuth();
  const [username, setU] = useState('');
  const [password, setP] = useState('');
  const [err, setErr] = useState('');
  if (user) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    try { await login(username, password); } catch (x) { setErr(x.message); }
  };
  return (
    <div className="login">
      <section className="login-intro">
        <img src="/srms-illustration.svg" alt="Illustration of a student reviewing academic results" />
        <span className="eyebrow">STUDENT SUCCESS, IN ONE PLACE</span>
        <h1>Clear progress.<br />Confident next steps.</h1>
        <p>Course registration, results, and academic progress in a single secure portal.</p>
      </section>
      <form onSubmit={submit} className="card">
        <span className="brand-mark" aria-hidden="true">SWE</span>
        <h2>Student Result Management System</h2>
        <p className="muted">Department of Software Engineering, SUST</p>
        <input aria-label="Username" autoComplete="username" placeholder="Username" value={username} onChange={(e) => setU(e.target.value)} />
        <input aria-label="Password" autoComplete="current-password" placeholder="Password" type="password" value={password} onChange={(e) => setP(e.target.value)} />
        {err && <p className="err">{err}</p>}
        <button type="submit">Login</button>
      </form>
    </div>
  );
}
