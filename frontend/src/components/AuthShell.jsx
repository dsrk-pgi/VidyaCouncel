import { Link } from 'react-router-dom';

const VARIANTS = {
  home: {
    badge: 'Counseling Portal',
    title: 'CounselFlow',
    subtitle: 'ABVMU CNET-2026 · SGPGIMS College of Nursing',
    accent: 'from-brand-accent via-brand-primary to-brand-gold',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-7 w-7" aria-hidden="true">
        <path
          d="M12 3L3 8v8l9 5 9-5V8l-9-5Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d="M12 12l9-5M12 12v10M12 12L3 7" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
  },
  admin: {
    badge: 'Restricted Access',
    title: 'Admin Cockpit',
    subtitle: 'Secure console for counseling operations',
    accent: 'from-brand-gold via-brand-warning to-brand-accent',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-7 w-7" aria-hidden="true">
        <rect x="5" y="11" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 11V8a4 4 0 118 0v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  candidate: {
    badge: 'Candidate Access',
    title: 'Welcome Back',
    subtitle: 'Continue your counseling application journey',
    accent: 'from-brand-teal via-brand-primary to-brand-accent',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-7 w-7" aria-hidden="true">
        <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M6 20c0-3.314 2.686-6 6-6s6 2.686 6 6"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  register: {
    badge: 'New Application',
    title: 'Join CounselFlow',
    subtitle: 'Register once, then complete your full application',
    accent: 'from-brand-accent via-brand-teal to-brand-primary',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-7 w-7" aria-hidden="true">
        <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="4" y="4" width="16" height="16" rx="4" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
  },
};

export default function AuthShell({ variant = 'home', children, footer, showHomeLink = true }) {
  const config = VARIANTS[variant] || VARIANTS.home;

  return (
    <div className="auth-page">
      <div className="auth-bg" aria-hidden="true">
        <div className="auth-orb auth-orb-1" />
        <div className="auth-orb auth-orb-2" />
        <div className="auth-orb auth-orb-3" />
        <div className="auth-grid" />
      </div>

      <div className="auth-container">
        <aside className="auth-brand">
          <div className="auth-brand-inner">
            <div className={`auth-icon-wrap bg-gradient-to-br ${config.accent}`}>{config.icon}</div>
            <p className="auth-badge">{config.badge}</p>
            <h1 className="auth-title">{config.title}</h1>
            <p className="auth-subtitle">{config.subtitle}</p>

            <ul className="auth-features">
              <li>
                <span className="auth-feature-dot" />
                120-question CNET matrix validation
              </li>
              <li>
                <span className="auth-feature-dot" />
                60-seat live counseling allocation
              </li>
              <li>
                <span className="auth-feature-dot" />
                Secure document upload &amp; audit trail
              </li>
            </ul>
          </div>
        </aside>

        <div className="auth-card">
          <div className="auth-card-glow" aria-hidden="true" />
          <div className="auth-card-inner">{children}</div>
          {footer}
        </div>
      </div>

      {showHomeLink && (
        <Link to="/" className="auth-home-link">
          ← Back to portal home
        </Link>
      )}
    </div>
  );
}

export function AuthField({ label, id, type = 'text', value, onChange, placeholder, required, minLength }) {
  return (
    <div className="auth-field">
      <label htmlFor={id} className="auth-label">
        {label}
      </label>
      <input
        id={id}
        type={type}
        required={required}
        minLength={minLength}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="auth-input"
      />
    </div>
  );
}

export function AuthButton({ children, disabled, type = 'submit' }) {
  return (
    <button type={type} disabled={disabled} className="auth-button">
      <span className="auth-button-shine" aria-hidden="true" />
      {children}
    </button>
  );
}

export function AuthError({ message }) {
  if (!message) return null;
  return (
    <div className="auth-error" role="alert">
      {message}
    </div>
  );
}

export function AuthFooterLinks({ links }) {
  return (
    <div className="auth-footer-links">
      {links.map(({ to, label, highlight }) => (
        <Link key={to} to={to} className={highlight ? 'auth-link-highlight' : 'auth-link'}>
          {label}
        </Link>
      ))}
    </div>
  );
}
