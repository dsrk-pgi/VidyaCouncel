import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import AuthShell, { AuthButton, AuthError, AuthField, AuthFooterLinks } from '../components/AuthShell.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function CandidateLogin() {
  const { loginCandidate, isCandidate, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && isCandidate) {
    return <Navigate to="/candidate/portal" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await loginCandidate(form.email, form.password);
      navigate('/candidate/portal');
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      variant="candidate"
      footer={
        <AuthFooterLinks
          links={[
            { to: '/candidate/register', label: 'Create an account', highlight: true },
            { to: '/admin/login', label: 'Admin login' },
          ]}
        />
      }
    >
      <div className="auth-mobile-brand">
        <p className="auth-badge">Candidate Access</p>
        <h2 className="auth-title">Welcome Back</h2>
      </div>

      <h2 className="auth-card-heading">Candidate Login</h2>
      <p className="auth-card-desc">Sign in to view, complete, or update your counseling application</p>

      <form onSubmit={handleSubmit} className="auth-form">
        <AuthField
          id="login-email"
          label="Email"
          type="email"
          required
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          placeholder="you@example.com"
        />
        <AuthField
          id="login-password"
          label="Password"
          type="password"
          required
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          placeholder="Your password"
        />
        <AuthError message={error} />
        <AuthButton disabled={submitting}>{submitting ? 'Signing in…' : 'Sign In'}</AuthButton>
      </form>
    </AuthShell>
  );
}
