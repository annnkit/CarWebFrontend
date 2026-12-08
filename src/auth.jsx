import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api, getSession, setSession } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getSession());

  useEffect(() => {
    const sync = () => setUser(getSession());
    window.addEventListener('session', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('session', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const value = useMemo(() => {
    async function login(username, password) {
      const data = await api('/api/users/login/', {
        method: 'POST',
        auth: false,
        body: { username, password },
      });
      const session = {
        access: data.access,
        refresh: data.refresh,
        username: data.username || username,
        role: data.role || 'user',
      };
      setSession(session);
      setUser(session);
      return session;
    }

    async function register(username, email, password) {
      await api('/api/users/register/', {
        method: 'POST',
        auth: false,
        body: { username, email, password },
      });
      return login(username, password);
    }

    function logout() {
      setSession(null);
      setUser(null);
    }

    return {
      user,
      isAdmin: user?.role === 'admin',
      login,
      register,
      logout,
    };
  }, [user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
