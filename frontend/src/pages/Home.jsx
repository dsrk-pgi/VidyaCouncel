import { Link } from 'react-router-dom';
import AuthShell from '../components/AuthShell.jsx';

export default function Home() {
  return (
    <AuthShell variant="home" footer={null} showHomeLink={false}>
      <div className="auth-mobile-brand">
        <p className="auth-badge">Counseling Portal</p>
        <h2 className="auth-title">CounselFlow</h2>
        <p className="auth-subtitle">ABVMU CNET-2026 · SGPGIMS College of Nursing</p>
      </div>

      <h2 className="auth-card-heading">Get Started</h2>
      <p className="auth-card-desc">Choose how you want to access the counseling portal</p>

      <div className="auth-actions">
        <Link to="/candidate/register" className="auth-button auth-button-link">
          Candidate Registration
        </Link>
        <Link to="/candidate/login" className="auth-button-secondary">
          Candidate Login
        </Link>
      </div>

      <div className="auth-divider">or</div>

      <Link to="/admin/login" className="auth-link-highlight mt-4 block text-center">
        Admin Login →
      </Link>
    </AuthShell>
  );
}
