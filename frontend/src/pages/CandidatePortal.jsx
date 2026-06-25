import { Navigate } from 'react-router-dom';
import CandidateApplicationForm from '../components/CandidateApplicationForm.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function CandidatePortal() {
  const { isCandidate, loading, logout } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-brand-olive-950 text-brand-muted">
        Loading…
      </div>
    );
  }

  if (!isCandidate) {
    return <Navigate to="/candidate/login" replace />;
  }

  return (
    <div className="min-h-screen bg-brand-olive-950">
      <header className="border-b border-brand-border bg-brand-olive-900/95">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-brand-muted">Candidate Portal</p>
            <h1 className="text-xl font-semibold text-brand-olive-50">CounselFlow Application</h1>
            <p className="mt-1 text-xs text-brand-muted">
              View or update your application — login anytime before admin approval
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="rounded-lg border border-brand-border px-4 py-2 text-sm text-brand-muted hover:text-brand-olive-50"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6">
        <CandidateApplicationForm />
      </main>
    </div>
  );
}
