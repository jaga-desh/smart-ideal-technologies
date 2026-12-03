import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { adminApiRequest } from './adminApi.js';

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const [auth, setAuth] = useState({ status: 'checking', admin: null, csrfToken: '', message: '' });

  const refreshSession = useCallback(async () => {
    setAuth((current) => ({ ...current, status: 'checking', message: '' }));
    try {
      const result = await adminApiRequest('/api/admin/auth/session');
      setAuth({
        status: result.authenticated ? 'authenticated' : 'unauthenticated',
        admin: result.admin ?? null,
        csrfToken: result.csrfToken ?? '',
        message: '',
      });
    } catch {
      setAuth({
        status: 'error',
        admin: null,
        csrfToken: '',
        message: 'The admin service is unavailable. Check the local API and try again.',
      });
    }
  }, []);

  useEffect(() => {
    let active = true;
    adminApiRequest('/api/admin/auth/session').then((result) => {
      if (!active) return;
      setAuth({
        status: result.authenticated ? 'authenticated' : 'unauthenticated',
        admin: result.admin ?? null,
        csrfToken: result.csrfToken ?? '',
        message: '',
      });
    }).catch(() => {
      if (!active) return;
      setAuth({
        status: 'error',
        admin: null,
        csrfToken: '',
        message: 'The admin service is unavailable. Check the local API and try again.',
      });
    });
    return () => { active = false; };
  }, []);

  const login = useCallback(async ({ username, password, csrfToken }) => {
    const result = await adminApiRequest('/api/admin/auth/login', {
      method: 'POST',
      csrfToken,
      body: { username, password },
    });
    setAuth({
      status: 'authenticated',
      admin: result.admin,
      csrfToken: result.csrfToken,
      message: '',
    });
  }, []);

  const logout = useCallback(async () => {
    await adminApiRequest('/api/admin/auth/logout', {
      method: 'POST',
      csrfToken: auth.csrfToken,
    });
    setAuth({ status: 'unauthenticated', admin: null, csrfToken: '', message: '' });
  }, [auth.csrfToken]);

  return (
    <AdminAuthContext.Provider value={{ ...auth, login, logout, refreshSession }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const value = useContext(AdminAuthContext);
  if (!value) throw new Error('useAdminAuth must be used within AdminAuthProvider.');
  return value;
}

export function ProtectedAdminRoute({ children }) {
  const auth = useAdminAuth();
  const location = useLocation();

  if (auth.status === 'checking') {
    return <div className="admin-state-screen" role="status">Checking your admin session…</div>;
  }
  if (auth.status === 'error') {
    return (
      <div className="admin-state-screen">
        <p role="alert">{auth.message}</p>
        <button className="admin-button admin-button-primary" type="button" onClick={auth.refreshSession}>Try again</button>
      </div>
    );
  }
  if (auth.status !== 'authenticated') {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }
  return children;
}
