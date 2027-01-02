// Navbar component - Desktop + Mobile app-like
import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout, isAuthenticated, isModerator } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
    setUserMenuOpen(false);
  };

  // Check if we're on an inner page (not home)
  const isInnerPage = location.pathname !== '/';

  // Mobile tab bar tabs
  const tabs = [
    { path: '/', label: 'Home', icon: HomeIcon },
    { path: '/browse', label: 'Browse', icon: SearchIcon },
    { path: '/upload', label: 'Upload', icon: UploadIcon, auth: true },
    { path: '/requests', label: 'Wanted', icon: RequestIcon },
    { path: isAuthenticated ? '/profile' : '/login', label: 'Profile', icon: UserIcon, auth: isAuthenticated },
  ];

  return (
    <>
      {/* Mobile Top Bar (slim, with back arrow on inner pages) */}
      <header className="app-topbar no-print" role="banner">
        {isInnerPage ? (
          <button
            className="app-topbar-back"
            onClick={() => navigate(-1)}
            aria-label="Go back"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
        ) : (
          <div style={{ width: 44 }} />
        )}
        <span className="app-topbar-title">
          {getPageTitle(location.pathname)}
        </span>
        <div style={{ width: 44 }} />
      </header>

      {/* Mobile Bottom Tab Bar */}
      <nav className="app-tabbar no-print" role="navigation" aria-label="Main navigation">
        {tabs.map((tab) => {
          const isActive = isTabActive(tab.path, location.pathname);
          const needsAuth = tab.auth && !isAuthenticated;
          return (
            <Link
              key={tab.path}
              to={needsAuth ? '/login' : tab.path}
              className={`app-tabbar-item ${isActive ? 'active' : ''}`}
              aria-current={isActive ? 'page' : undefined}
              onClick={needsAuth ? (e) => {
                e.preventDefault();
                navigate('/login', { state: { from: tab.path } });
              } : undefined}
            >
              <tab.icon className="app-tabbar-icon" aria-hidden="true" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Desktop Navbar (hidden on mobile via CSS) */}
      <header className="navbar-header no-print" role="banner">
        <div className="navbar-inner container">
          <Link to="/" className="navbar-brand" aria-label="ExamBank Home">
            ExamBank
          </Link>

          <div className="navbar-links" role="navigation" aria-label="Main navigation">
            <Link to="/" className={`navbar-link ${location.pathname === '/' ? 'active' : ''}`}>Home</Link>
            <Link to="/browse" className={`navbar-link ${location.pathname === '/browse' ? 'active' : ''}`}>Browse</Link>
            <Link to="/requests" className={`navbar-link ${location.pathname === '/requests' ? 'active' : ''}`}>Wanted</Link>
            <Link to="/leaderboard" className={`navbar-link ${location.pathname === '/leaderboard' ? 'active' : ''}`}>Leaderboard</Link>
          </div>

          <div className="navbar-actions">
            {isAuthenticated ? (
              <>
                <Link to="/upload" className="btn btn-primary btn-sm">Upload</Link>
                <div className="navbar-user" ref={userMenuRef}>
                  <button
                    className="navbar-user-btn"
                    onClick={() => setUserMenuOpen((open) => !open)}
                    aria-expanded={userMenuOpen}
                    aria-haspopup="true"
                    aria-label="User menu"
                  >
                    <span>{user?.displayName || 'Account'}</span>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </button>
                  {userMenuOpen && (
                    <div className="navbar-dropdown" role="menu">
                      <Link
                        to="/profile"
                        className="navbar-dropdown-item"
                        role="menuitem"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                          <circle cx="12" cy="7" r="4" />
                        </svg>
                        Profile
                      </Link>
                      <Link
                        to="/upload"
                        className="navbar-dropdown-item"
                        role="menuitem"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="17 8 12 3 7 8" />
                          <line x1="12" y1="3" x2="12" y2="15" />
                        </svg>
                        Upload Paper
                      </Link>
                      {isModerator && (
                        <Link
                          to="/admin"
                          className="navbar-dropdown-item"
                          role="menuitem"
                          onClick={() => setUserMenuOpen(false)}
                        >
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                            <circle cx="12" cy="12" r="3" />
                            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                          </svg>
                          Admin
                        </Link>
                      )}
                      <hr className="divider" />
                      <button
                        onClick={handleLogout}
                        className="navbar-dropdown-item danger"
                        role="menuitem"
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                          <polyline points="16 17 21 12 16 7" />
                          <line x1="21" y1="12" x2="9" y2="12" />
                        </svg>
                        Logout
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">Login</Link>
                <Link to="/register" className="btn btn-primary btn-sm">Sign Up</Link>
              </>
            )}
          </div>
        </div>
      </header>
    </>
  );
}

function getPageTitle(pathname) {
  if (pathname === '/') return 'ExamBank';
  if (pathname === '/browse') return 'Browse';
  if (pathname.startsWith('/browse?')) return 'Browse';
  if (pathname.startsWith('/courses/')) return 'Course';
  if (pathname.startsWith('/papers/')) return 'Paper';
  if (pathname === '/upload') return 'Upload';
  if (pathname === '/requests') return 'Wanted';
  if (pathname.startsWith('/requests/')) return 'Request';
  if (pathname === '/leaderboard') return 'Leaderboard';
  if (pathname === '/login') return 'Login';
  if (pathname === '/register') return 'Sign Up';
  if (pathname === '/forgot-password') return 'Forgot Password';
  if (pathname === '/reset-password') return 'Reset Password';
  if (pathname === '/profile' || pathname.startsWith('/profile/')) return 'Profile';
  if (pathname === '/admin') return 'Admin';
  return 'ExamBank';
}

function isTabActive(tabPath, currentPath) {
  if (tabPath === '/') return currentPath === '/';
  if (tabPath === '/browse') return currentPath.startsWith('/browse');
  if (tabPath === '/requests') return currentPath.startsWith('/requests');
  if (tabPath === '/upload') return currentPath === '/upload';
  if (tabPath === '/profile' || tabPath === '/login') return currentPath.startsWith('/profile') || currentPath === '/login';
  return false;
}

// Icon components
function HomeIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  );
}

function SearchIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function UploadIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}

function RequestIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
    </svg>
  );
}

function UserIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}