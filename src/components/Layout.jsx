import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useSaved } from '../saved.js';

export default function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const { saved } = useSaved();
  const navigate = useNavigate();
  const [picture, setPicture] = useState('');

  useEffect(() => {
    if (!user) {
      setPicture('');
      return undefined;
    }
    let cancelled = false;
    const load = () => {
      api('/api/users/profile/')
        .then((data) => {
          if (!cancelled) setPicture(data.profile_picture || '');
        })
        .catch(() => {
          if (!cancelled) setPicture('');
        });
    };
    load();
    window.addEventListener('profile', load);
    return () => {
      cancelled = true;
      window.removeEventListener('profile', load);
    };
  }, [user]);

  function signOut() {
    logout();
    navigate('/');
  }

  return (
    <div className="shell">
      <a className="skip" href="#main">Skip to content</a>
      <header className="topbar">
        <Link className="brand" to="/">
          <span className="brand-mark" aria-hidden="true">M</span>
          <span>
            <strong>Marlow</strong>
            <small>Used car catalog</small>
          </span>
        </Link>
        <nav className="nav">
          <NavLink to="/" end>Showroom</NavLink>
          {user && <NavLink to="/?saved=1">Saved{saved.length ? <em>{saved.length}</em> : null}</NavLink>}
          {isAdmin && <NavLink to="/admin">Inventory</NavLink>}
          {isAdmin && <NavLink to="/admin/sold">Sold</NavLink>}
        </nav>
        <div className="account">
          {user ? (
            <>
              <Link className="who" to="/profile">
                <Avatar src={picture} name={user.username} />
                <span>
                  <span className="who-name">{user.username}</span>
                  <small>{isAdmin ? 'Administrator' : 'Buyer'}</small>
                </span>
              </Link>
              <button className="btn ghost" type="button" onClick={signOut}>Sign out</button>
            </>
          ) : (
            <>
              <Link className="btn ghost" to="/login">Sign in</Link>
              <Link className="btn solid" to="/register">Create account</Link>
            </>
          )}
        </div>
      </header>
      <main id="main">
        <Outlet />
      </main>
      <footer className="foot">
        <p>Marlow lists cars already in the workshop. Purchases are recorded here — there is no card payment.</p>
        <p>Cars marked sold leave the showroom until an administrator restores them.</p>
      </footer>
    </div>
  );
}

export function PageLoader({ label = 'Loading the lot…' }) {
  return (
    <div className="loader" role="status">
      <span className="spinner" />
      <p>{label}</p>
    </div>
  );
}

export function Banner({ tone = 'error', children }) {
  if (!children) return null;
  return <div className={`banner ${tone}`} role={tone === 'error' ? 'alert' : 'status'}>{children}</div>;
}

export function Avatar({ src, name, large = false }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const letter = (name || '?').trim().charAt(0).toUpperCase() || '?';
  const className = large ? 'avatar lg' : 'avatar';
  if (!src || failed) {
    return <span className={`${className} fallback`} aria-hidden="true">{letter}</span>;
  }
  return <img className={className} src={src} alt="" onError={() => setFailed(true)} />;
}

export function Photo({ src, alt = '', label = 'Car' }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (!src || failed) return <Placeholder label={label} />;
  return <img src={src} alt={alt} onError={() => setFailed(true)} />;
}

export function Thumb({ src, label }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const letter = (label || 'Car').trim().charAt(0).toUpperCase();
  if (!src || failed) return <span className="thumb empty">{letter}</span>;
  return <img className="thumb" src={src} alt="" onError={() => setFailed(true)} />;
}

export function Placeholder({ label }) {
  const letter = (label || 'Car').trim().charAt(0).toUpperCase();
  return (
    <div className="placeholder" aria-hidden="true">
      <svg viewBox="0 0 320 180" className="placeholder-art">
        <path d="M28 126h264l-22-46c-6-12-16-20-30-22l-38-8c-18-4-28-12-40-22H112c-10 8-22 16-40 20l-22 4c-14 2-24 10-30 22L28 126z" />
        <circle cx="96" cy="128" r="16" />
        <circle cx="224" cy="128" r="16" />
      </svg>
      <span>{letter}</span>
    </div>
  );
}
