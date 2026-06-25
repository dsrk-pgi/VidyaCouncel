import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import AuthShell, { AuthButton, AuthError, AuthField, AuthFooterLinks } from '../components/AuthShell.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function AdminLogin() {
  const { loginAdmin, isAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await loginAdmin(password);
      navigate('/admin');
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      variant="admin"
      footer={
        <AuthFooterLinks
          links={[{ to: '/candidate/login', label: 'Candidate login instead' }]}
        />
      }
    >
      <div className="auth-mobile-brand">
        <p className="auth-badge">Restricted Access</p>
        <h2 className="auth-title">Admin Cockpit</h2>
      </div>

      <h2 className="auth-card-heading">Sign in to Admin</h2>
      <p className="auth-card-desc">Enter your administrator credentials to continue</p>

      <form onSubmit={handleSubmit} className="auth-form">
        <AuthField
          id="admin-password"
          label="Password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter admin password"
        />
        <AuthError message={error} />
        <AuthButton disabled={submitting}>{submitting ? 'Signing in…' : 'Sign In'}</AuthButton>
      </form>
    </AuthShell>
  );
}
