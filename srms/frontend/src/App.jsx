import { Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import Login from './pages/Login.jsx';
import Courses from './pages/Courses.jsx';
import Assign from './pages/Assign.jsx';
import Users from './pages/Users.jsx';
import Marks from './pages/Marks.jsx';
import Tabulation from './pages/Tabulation.jsx';
import Results from './pages/Results.jsx';
import Schedule from './pages/Schedule.jsx';
import SemesterTabulation from './pages/SemesterTabulation.jsx';

function Guard({ roles, children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="pad">Loading...</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

function TabulationPage() {
  const { user } = useAuth();
  return user.role === 'admin' ? <SemesterTabulation /> : <Tabulation />;
}

function Shell({ children }) {
  const { user, logout } = useAuth();
  const staff = user.role === 'admin' || user.role === 'teacher';
  return (
    <>
      <header className="nav no-print">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">SWE</span>
          <span className="brand-copy"><strong>Student Results</strong><small>Software Engineering · SUST</small></span>
        </div>
        <nav>
          <NavLink to="/">Courses</NavLink>
          {user.role === 'teacher' && <NavLink to="/marks">Marks</NavLink>}
          {staff && <NavLink to="/tabulation">Tabulation</NavLink>}
          {user.role === 'student' && <NavLink to="/results">My Results</NavLink>}
          {user.role === 'admin' && <NavLink to="/schedule">Schedule</NavLink>}
          {user.role === 'admin' && <NavLink to="/users">Users</NavLink>}
        </nav>
        <span className="nav-user"><b>{user.name}</b><span className="muted">{user.role}</span><button onClick={logout}>Logout</button></span>
      </header>
      <main className="pad">{children}</main>
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<Guard><Shell><Courses /></Shell></Guard>} />
      <Route path="/assign/:id" element={<Guard roles={['admin']}><Shell><Assign /></Shell></Guard>} />
      <Route path="/schedule" element={<Guard roles={['admin']}><Shell><Schedule /></Shell></Guard>} />
      <Route path="/users" element={<Guard roles={['admin']}><Shell><Users /></Shell></Guard>} />
      <Route path="/marks" element={<Guard roles={['teacher']}><Shell><Marks /></Shell></Guard>} />
      <Route path="/tabulation" element={<Guard roles={['admin', 'teacher']}><Shell><TabulationPage /></Shell></Guard>} />
      <Route path="/results" element={<Guard roles={['student']}><Shell><Results /></Shell></Guard>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
