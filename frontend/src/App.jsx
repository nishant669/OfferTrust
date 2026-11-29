
import { Navigate, Route, Routes, Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  LayoutDashboard,
  FileCheck2,
  Users,
  LogOut,
  BriefcaseBusiness,
  ClipboardList
} from 'lucide-react';

import { useAuth } from './state/AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Offers from './pages/Offers';
import Verification from './pages/Verification';
import Admin from './pages/Admin';
import ReportFraud from './pages/ReportFraud';
import AccountSecurity from './pages/AccountSecurity';

function Guard({ children, roles }) {
  const { user, loading } = useAuth();

  if (loading) return <div className="center">Loading OfferTrust…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}

function Shell({ children }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link to="/" className="brand">
          <span className="brand-icon"><ShieldCheck /></span>
          <span>
            OfferTrust
            <small>Verified hiring ecosystem</small>
          </span>
        </Link>

        <div className="nav-label">WORKSPACE</div>

        <Link to="/">
          <LayoutDashboard size={18} /> Overview
        </Link>

        <Link to="/offers">
          <FileCheck2 size={18} /> Offers
        </Link>

        <Link to="/account-security">
          <ShieldCheck size={18} /> Account verification
        </Link>

        {user?.role === 'candidate' && (
          <Link to="/verification">
            <ClipboardList size={18} /> Trust checks
          </Link>
        )}

        {user?.role === 'admin' && (
          <Link to="/admin">
            <Users size={18} /> Admin review
          </Link>
        )}

        <Link to="/report">
          <BriefcaseBusiness size={18} /> Report fraud
        </Link>

        <div className="side-bottom">
          <div className="user-mini">
            <div className="avatar">
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div>
              <b>{user?.name}</b>
              <small>{user?.role}</small>
            </div>
          </div>

          <button
            className="logout"
            onClick={() => {
              logout();
              nav('/login');
            }}
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <span className="eyebrow">RECRUITMENT TRUST PLATFORM</span>
            <h2>Welcome back, {user?.name?.split(' ')[0]}</h2>
          </div>
          <span className="role-pill">{user?.role}</span>
        </header>

        {children}
      </main>
    </div>
  );
}

export default function App() {
  const { user, loading } = useAuth();

  if (loading) return <div className="center">Loading…</div>;

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/" /> : <Login />}
      />

      <Route
        path="/"
        element={
          <Guard>
            <Shell><Dashboard /></Shell>
          </Guard>
        }
      />

      <Route
        path="/offers"
        element={
          <Guard>
            <Shell><Offers /></Shell>
          </Guard>
        }
      />

      <Route
        path="/account-security"
        element={
          <Guard>
            <Shell><AccountSecurity /></Shell>
          </Guard>
        }
      />

      <Route
        path="/verification"
        element={
          <Guard roles={['candidate']}>
            <Shell><Verification /></Shell>
          </Guard>
        }
      />

      <Route
        path="/admin"
        element={
          <Guard roles={['admin']}>
            <Shell><Admin /></Shell>
          </Guard>
        }
      />

      <Route
        path="/report"
        element={
          <Guard>
            <Shell><ReportFraud /></Shell>
          </Guard>
        }
      />

      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}
