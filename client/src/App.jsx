import { useEffect, useState } from 'react';
import {
  BrowserRouter,
  NavLink,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom';
import { api } from './api.js';
import Dashboard from './pages/Dashboard.jsx';
import Today from './pages/Today.jsx';
import Roadmap from './pages/Roadmap.jsx';
import Syllabus from './pages/Syllabus.jsx';
import CodingPractice from './pages/CodingPractice.jsx';
import AptitudePractice from './pages/AptitudePractice.jsx';
import ImportExport from './pages/ImportExport.jsx';

export default function App() {
  const [auth, setAuth] = useState({
    loading: true,
    authRequired: false,
    authenticated: false,
  });
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [theme, setTheme] = useState(
    () => localStorage.getItem('tcs-theme') || 'light'
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('tcs-theme', theme);
  }, [theme]);

  const checkAuth = () => {
    api
      .authStatus()
      .then((res) =>
        setAuth({
          loading: false,
          authRequired: Boolean(res.authRequired),
          authenticated: Boolean(res.authenticated),
        })
      )
      .catch(() =>
        setAuth({ loading: false, authRequired: true, authenticated: false })
      );
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    try {
      await api.login(password);
      setPassword('');
      checkAuth();
    } catch (err) {
      setLoginError(err.message);
    }
  };

  const handleLogout = async () => {
    await api.logout();
    checkAuth();
  };

  if (auth.loading) {
    return (
      <div className="main">
        <div className="card">Checking session...</div>
      </div>
    );
  }

  if (auth.authRequired && !auth.authenticated) {
    return (
      <div className="login-wrap">
        <form className="card stack" onSubmit={handleLogin}>
          <div className="row-between">
            <h1 style={{ margin: 0, fontSize: 18 }}>TCS Prep Tracker</h1>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            >
              {theme === 'light' ? 'Dark' : 'Light'}
            </button>
          </div>
          <p className="page-subtitle">
            Enter your workspace password to access your study plan and progress.
          </p>
          {loginError ? <div className="alert alert-error">{loginError}</div> : null}
          <input
            type="password"
            className="input"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-primary">
            Sign in
          </button>
        </form>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <div className="app-shell">
        <header className="topbar">
          <div className="topbar-inner">
            <div className="brand">
              <span>TCS Prep Tracker</span>
              <span className="brand-badge">Java NQT 2027</span>
            </div>
            <nav className="nav" aria-label="Primary navigation">
              <NavLink to="/" end>
                Dashboard
              </NavLink>
              <NavLink to="/today">Today</NavLink>
              <NavLink to="/roadmap">Roadmap</NavLink>
              <NavLink to="/syllabus">Syllabus</NavLink>
              <NavLink to="/coding">Coding</NavLink>
              <NavLink to="/aptitude">Aptitude</NavLink>
              <NavLink to="/import">Import / Export</NavLink>
            </nav>
            <div className="topbar-actions">
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              >
                {theme === 'light' ? 'Dark' : 'Light'}
              </button>
              {auth.authRequired ? (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={handleLogout}
                >
                  Lock
                </button>
              ) : null}
            </div>
          </div>
        </header>

        <main className="main">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/today" element={<Today />} />
            <Route path="/roadmap" element={<Roadmap />} />
            <Route path="/syllabus" element={<Syllabus />} />
            <Route path="/coding" element={<CodingPractice />} />
            <Route path="/aptitude" element={<AptitudePractice />} />
            <Route path="/import" element={<ImportExport />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
