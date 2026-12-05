import { BarChart3, ExternalLink, FileText, LogOut, Settings } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';

export default function AdminLayout({ adminName, onLogout, loggingOut, active, children }) {
  return (
    <div className="admin-page">
      <a className="skip-link" href="#admin-main">Skip to admin content</a>
      <header className="admin-topbar">
        <div className="admin-topbar-inner">
          <Link className="admin-brand" to="/admin" aria-label="Smart Ideal Technologies admin dashboard">
            <span className="admin-brand-mark" aria-hidden="true"><span /><span /><span /><span /></span>
            <span><strong>Smart Ideal Technologies</strong><small>ADMINISTRATION</small></span>
          </Link>
          <div className="admin-topbar-actions">
            <span className="admin-account-name">Signed in as <strong>{adminName || 'Administrator'}</strong></span>
            <Link className="admin-public-link" to="/" target="_blank" rel="noreferrer">
              Public site <ExternalLink size={14} aria-hidden="true" />
            </Link>
            <button className="admin-button admin-button-quiet" type="button" onClick={onLogout} disabled={loggingOut}>
              <LogOut size={16} aria-hidden="true" /> {loggingOut ? 'Signing out…' : 'Log out'}
            </button>
          </div>
        </div>
      </header>
      <nav className="admin-nav" aria-label="Admin sections">
        <NavLink to="/admin" end className={active === 'settings' ? 'admin-nav-link is-active' : 'admin-nav-link'} aria-current={active === 'settings' ? 'page' : undefined}>
          <Settings size={16} aria-hidden="true" /> Company settings
        </NavLink>
        <NavLink to="/admin/submissions" className={active === 'submissions' ? 'admin-nav-link is-active' : 'admin-nav-link'} aria-current={active === 'submissions' ? 'page' : undefined}>
          <FileText size={16} aria-hidden="true" /> Form Submissions
        </NavLink>
        <NavLink to="/admin/statistics" className={active === 'statistics' ? 'admin-nav-link is-active' : 'admin-nav-link'} aria-current={active === 'statistics' ? 'page' : undefined}>
          <BarChart3 size={16} aria-hidden="true" /> Homepage Statistics
        </NavLink>
      </nav>
      {children}
      <footer className="admin-footer"><span>Smart Ideal Technologies administration</span><Link to="/">Return to public site <ExternalLink size={14} aria-hidden="true" /></Link></footer>
    </div>
  );
}
