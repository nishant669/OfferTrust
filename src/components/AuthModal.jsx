import { useEffect, useRef, useState } from 'react';
import { LockKeyhole, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

/**
 * Accessible RBAC Sign In / Register modal supporting Candidate, HR, and Admin sessions.
 */
export function AuthModal({ isOpen, onClose, onSuccessRedirect }) {
  const { signInUser } = useApp();
  const [mode, setMode] = useState('signin');
  const [role, setRole] = useState('candidate');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [password, setPassword] = useState('');
  const roleSelectRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    roleSelectRef.current?.focus();
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    signInUser({ role, name, email, company });
    if (typeof onSuccessRedirect === 'function') {
      onSuccessRedirect(role === 'admin' ? 'blacklist' : role);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-forest-700">
              Role-Based Access Control
            </span>
            <h2 id="auth-modal-title" className="mt-0.5 text-lg font-bold text-slate-900">
              {mode === 'signin' ? 'Sign In to VeriOffer' : 'Register New Account'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Sign In modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            aria-pressed={mode === 'signin'}
            onClick={() => setMode('signin')}
            className={`rounded-lg py-1.5 text-xs font-semibold ${
              mode === 'signin' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            aria-pressed={mode === 'register'}
            onClick={() => setMode('register')}
            className={`rounded-lg py-1.5 text-xs font-semibold ${
              mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label htmlFor="auth-role" className="block text-xs font-semibold text-slate-700">
              Portal Role
            </label>
            <select
              ref={roleSelectRef}
              id="auth-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="candidate">Candidate (Student / Applicant)</option>
              <option value="hr">HR / Company Recruiter</option>
              <option value="admin">Placement Coordinator / Admin</option>
            </select>
          </div>

          <div>
            <label htmlFor="auth-name" className="block text-xs font-semibold text-slate-700">
              Full Name
            </label>
            <input
              id="auth-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Ananya Verma"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          {role === 'hr' && (
            <div>
              <label htmlFor="auth-company" className="block text-xs font-semibold text-slate-700">
                Organization Name
              </label>
              <input
                id="auth-company"
                type="text"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g., Atlassian India"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-700">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={role === 'hr' ? 'talent@company.com' : 'student@university.ac.in'}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-700">
              Session Passphrase
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter passphrase (session only)"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest-800"
          >
            <LockKeyhole className="h-4 w-4" aria-hidden="true" />
            {mode === 'signin' ? 'Sign In & Activate Role' : 'Create Verified Session'}
          </button>
        </form>
      </div>
    </div>
  );
}
