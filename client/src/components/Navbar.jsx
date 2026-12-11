import React, { useState, useEffect } from 'react';
import { Link, useLocation as useRouterLocation } from 'react-router-dom';
import { 
  Wind, 
  Activity, 
  BrainCircuit, 
  BarChart3, 
  HeartPulse, 
  Bell, 
  MapPin, 
  User, 
  LogOut,
  Info,
  Menu,
  X,
  Globe2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLocation } from '../context/LocationContext';
import { fetchAlerts } from '../services/api';

export default function Navbar() {
  const { user, logout, isAuthenticated } = useAuth();
  const { selectedCity } = useLocation();
  const routerLocation = useRouterLocation();
  const [unreadAlerts, setUnreadAlerts] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    async function checkAlerts() {
      try {
        const res = await fetchAlerts();
        const unread = (res.alerts || []).filter(a => !a.isRead).length;
        setUnreadAlerts(unread);
      } catch (e) {
        // Silently ignore if offline
      }
    }
    checkAlerts();
    const interval = setInterval(checkAlerts, 30000);
    return () => clearInterval(interval);
  }, []);

  const navLinks = [
    { name: 'Dashboard', path: '/dashboard', icon: Activity },
    { name: 'Live AQI', path: '/live', icon: Wind },
    { name: 'Satellite Vision', path: '/satellite', icon: Globe2 },
    { name: 'Prediction', path: '/prediction', icon: BrainCircuit },
    { name: 'Explainable AI', path: '/explain', icon: BrainCircuit },
    { name: 'Pollutants', path: '/pollutants', icon: BarChart3 },
    { name: 'Historical', path: '/history', icon: BarChart3 },
    { name: 'Health', path: '/health', icon: HeartPulse },
    { name: 'About', path: '/about', icon: Info }
  ];

  return (
    <header style={{
      background: 'rgba(10, 15, 29, 0.9)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      borderBottom: '1px solid var(--border-subtle)',
      position: 'sticky',
      top: 0,
      zIndex: 1100,
      width: '100%'
    }}>
      <div className="navbar-inner">
        {/* Logo */}
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexShrink: 0 }}>
          <div style={{
            background: 'var(--brand-gradient)',
            width: '38px',
            height: '38px',
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: 'var(--glow-brand)',
            flexShrink: 0
          }}>
            <Wind size={22} color="#ffffff" />
          </div>
          <div style={{ whiteSpace: 'nowrap' }}>
            <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '1.15rem', letterSpacing: '-0.02em', background: 'linear-gradient(to right, #ffffff, #38bdf8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', lineHeight: 1.2 }}>
              AQI Vision
            </div>
            <div className="navbar-subtitle" style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Explainable AI Platform
            </div>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="desktop-nav">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const active = routerLocation.pathname === link.path;
            return (
              <Link
                key={link.path}
                to={link.path}
                className="desktop-nav-link"
                style={{
                  color: active ? '#38bdf8' : 'var(--text-secondary)',
                  background: active ? 'rgba(56, 189, 248, 0.12)' : 'transparent'
                }}
              >
                <Icon size={15} className="desktop-nav-icon" style={{ flexShrink: 0 }} />
                <span>{link.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Section: Location Pill, Alerts, User Profile */}
        <div className="navbar-right">
          {/* Active City Pill */}
          <div className="navbar-city-pill" title={selectedCity}>
            <MapPin size={14} color="#38bdf8" style={{ flexShrink: 0 }} />
            <span className="navbar-city-text">{selectedCity}</span>
          </div>

          {/* Alerts Bell */}
          <Link
            to="/alerts"
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid var(--border-subtle)',
              color: unreadAlerts > 0 ? '#f59e0b' : 'var(--text-secondary)',
              transition: 'all 0.2s',
              flexShrink: 0
            }}
            title="Alert Notifications"
          >
            <Bell size={17} />
            {unreadAlerts > 0 && (
              <span style={{
                position: 'absolute',
                top: '-3px',
                right: '-3px',
                background: '#ef4444',
                color: '#ffffff',
                fontSize: '0.65rem',
                fontWeight: 700,
                minWidth: '18px',
                height: '18px',
                padding: '0 4px',
                borderRadius: '9999px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 8px rgba(239, 68, 68, 0.6)'
              }}>
                {unreadAlerts}
              </span>
            )}
          </Link>

          {/* User Profile or Login */}
          {isAuthenticated ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
              <Link
                to="/profile"
                className="navbar-profile-link"
                title={user?.name || 'Profile'}
              >
                <User size={15} style={{ flexShrink: 0 }} />
                <span className="navbar-username">{user?.name?.split(' ')[0] || 'Profile'}</span>
              </Link>
              <button
                onClick={logout}
                style={{
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '0.5rem',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  width: '36px',
                  height: '36px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
                title="Log Out"
                aria-label="Log Out"
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <div className="navbar-auth-desktop">
              <Link to="/login" className="btn-secondary" style={{ padding: '0.42rem 0.85rem', fontSize: '0.825rem', whiteSpace: 'nowrap' }}>
                Sign In
              </Link>
              <Link to="/register" className="btn-primary" style={{ padding: '0.42rem 0.85rem', fontSize: '0.825rem', whiteSpace: 'nowrap' }}>
                Get Started
              </Link>
            </div>
          )}

          {/* Mobile / Tablet Menu Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="mobile-toggle"
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Drawer */}
      {mobileMenuOpen && (
        <div className="mobile-drawer">
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.5rem',
            paddingBottom: '0.75rem',
            marginBottom: '0.25rem',
            borderBottom: '1px solid var(--border-subtle)'
          }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid var(--border-subtle)',
              padding: '0.35rem 0.75rem',
              borderRadius: '9999px',
              fontSize: '0.8rem',
              color: 'var(--text-secondary)'
            }}>
              <MapPin size={14} color="#38bdf8" />
              <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{selectedCity}</span>
            </div>

            {!isAuthenticated && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn-secondary"
                  style={{ padding: '0.4rem 0.85rem', fontSize: '0.82rem' }}
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn-primary"
                  style={{ padding: '0.4rem 0.85rem', fontSize: '0.82rem' }}
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.4rem' }}>
            {navLinks.map((link) => {
              const Icon = link.icon;
              const active = routerLocation.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setMobileMenuOpen(false)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                    padding: '0.7rem 0.85rem',
                    borderRadius: '0.5rem',
                    color: active ? '#38bdf8' : 'var(--text-secondary)',
                    background: active ? 'rgba(56, 189, 248, 0.12)' : 'transparent',
                    fontWeight: 500,
                    fontSize: '0.9rem'
                  }}
                >
                  <Icon size={17} style={{ flexShrink: 0 }} />
                  <span>{link.name}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      <style>{`
        .navbar-inner {
          max-width: 1440px;
          width: 100%;
          margin: 0 auto;
          padding: 0 1.25rem;
          min-height: 70px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
        }
        .desktop-nav {
          display: none;
          align-items: center;
          gap: 0.15rem;
          flex: 1 1 auto;
          justify-content: center;
          justify-content: safe center;
          min-width: 0;
          overflow-x: auto;
          scrollbar-width: none;
          -ms-overflow-style: none;
        }
        .desktop-nav::-webkit-scrollbar {
          display: none;
        }
        .desktop-nav-link {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          padding: 0.42rem 0.55rem;
          border-radius: 0.5rem;
          font-size: 0.8125rem;
          font-weight: 500;
          white-space: nowrap;
          flex-shrink: 0;
          transition: all 0.2s;
        }
        .desktop-nav-link:hover {
          color: #f8fafc !important;
          background: rgba(255, 255, 255, 0.06) !important;
        }
        .navbar-right {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          flex-shrink: 0;
        }
        .navbar-city-pill {
          display: flex;
          align-items: center;
          gap: 0.35rem;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid var(--border-subtle);
          padding: 0.36rem 0.7rem;
          border-radius: 9999px;
          font-size: 0.8rem;
          color: var(--text-secondary);
          max-width: 130px;
          flex-shrink: 0;
        }
        .navbar-city-text {
          font-weight: 600;
          color: var(--text-primary);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .navbar-profile-link {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          padding: 0.4rem 0.7rem;
          border-radius: 0.5rem;
          background: rgba(56, 189, 248, 0.12);
          border: 1px solid rgba(56, 189, 248, 0.25);
          color: #38bdf8;
          font-size: 0.84rem;
          font-weight: 600;
          white-space: nowrap;
          flex-shrink: 0;
        }
        .navbar-username {
          max-width: 105px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .navbar-auth-desktop {
          display: flex;
          align-items: center;
          gap: 0.45rem;
          flex-shrink: 0;
        }
        .mobile-toggle {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 38px;
          height: 38px;
          border-radius: 0.5rem;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid var(--border-subtle);
          color: var(--text-primary);
          cursor: pointer;
          flex-shrink: 0;
        }
        .mobile-drawer {
          background: var(--bg-secondary);
          border-top: 1px solid var(--border-subtle);
          border-bottom: 1px solid var(--border-subtle);
          padding: 1rem 1.25rem;
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          max-height: calc(100vh - 70px);
          overflow-y: auto;
        }
        @media (min-width: 1180px) {
          .desktop-nav { display: flex !important; }
          .mobile-toggle { display: none !important; }
          .mobile-drawer { display: none !important; }
        }
        @media (min-width: 1180px) and (max-width: 1399px) {
          .navbar-inner { padding: 0 0.85rem; gap: 0.5rem; }
          .navbar-subtitle { display: none; }
          .desktop-nav { gap: 0.1rem; }
          .desktop-nav-icon { display: none; }
          .desktop-nav-link { padding: 0.36rem 0.42rem; font-size: 0.78rem; }
          .navbar-city-pill { max-width: 108px; padding: 0.32rem 0.55rem; font-size: 0.76rem; }
          .navbar-profile-link { padding: 0.36rem 0.6rem; font-size: 0.8rem; }
          .navbar-username { max-width: 80px; }
        }
        @media (min-width: 1400px) {
          .desktop-nav { gap: 0.25rem; }
          .desktop-nav-link { padding: 0.45rem 0.65rem; font-size: 0.835rem; }
        }
        @media (max-width: 640px) {
          .navbar-inner { padding: 0 0.85rem; min-height: 64px; gap: 0.5rem; }
          .navbar-subtitle { display: none; }
          .navbar-city-pill { display: none; }
          .navbar-auth-desktop { display: none; }
          .navbar-username { max-width: 72px; }
        }
      `}</style>
    </header>
  );
}
