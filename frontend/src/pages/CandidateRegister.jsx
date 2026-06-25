import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import AuthShell, { AuthButton, AuthError, AuthField, AuthFooterLinks } from '../components/AuthShell.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function CandidateRegister() {
  const { registerCandidate, isCandidate, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', mobile: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && isCandidate) {
    return <Navigate to="/candidate/portal" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await registerCandidate(form.email, form.mobile, form.password);
      navigate('/candidate/portal');
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      variant="register"
      footer={
        <AuthFooterLinks
          links={[
            { to: '/candidate/login', label: 'Already registered? Sign in to update', highlight: true },
          ]}
        />
      }
    >
      <div className="auth-mobile-brand">
        <p className="auth-badge">New Application</p>
        <h2 className="auth-title">Join CounselFlow</h2>
      </div>

      <h2 className="auth-card-heading">Create Account</h2>
      <p className="auth-card-desc">Register with your email and mobile to begin applying</p>

      <form onSubmit={handleSubmit} className="auth-form">
        <AuthField
          id="reg-email"
          label="Email"
          type="email"
          required
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          placeholder="you@example.com"
        />
        <AuthField
          id="reg-mobile"
          label="Mobile"
          type="tel"
          required
          value={form.mobile}
          onChange={(e) => setForm({ ...form, mobile: e.target.value })}
          placeholder="10-digit mobile number"
        />
        <AuthField
          id="reg-password"
          label="Password"
          type="password"
          required
          minLength={6}
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          placeholder="Minimum 6 characters"
        />
        <AuthField
          id="reg-confirm"
          label="Confirm Password"
          type="password"
          required
          value={form.confirmPassword}
          onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
          placeholder="Re-enter password"
        />
        <AuthError message={error} />
        <AuthButton disabled={submitting}>
          {submitting ? 'Creating account…' : 'Register & Continue'}
        </AuthButton>
      </form>
    </AuthShell>
  );
}
