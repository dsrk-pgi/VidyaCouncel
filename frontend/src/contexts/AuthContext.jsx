import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { auth } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    auth.clearToken();
    setUser(null);
  }, []);

  const loginAdmin = useCallback(async (password) => {
    const data = await auth.adminLogin(password);
    auth.setToken(data.token);
    setUser({ role: 'admin' });
    return data;
  }, []);

  const loginCandidate = useCallback(async (email, password) => {
    const data = await auth.candidateLogin({ email, password });
    auth.setToken(data.token);
    setUser({ role: 'candidate', candidate: data.candidate });
    return data;
  }, []);

  const registerCandidate = useCallback(async (email, mobile, password) => {
    const data = await auth.candidateRegister({ email, mobile, password });
    auth.setToken(data.token);
    setUser({ role: 'candidate', candidate: data.candidate });
    return data;
  }, []);

  useEffect(() => {
    const token = auth.getToken();
    if (!token) {
      setLoading(false);
      return;
    }

    auth
      .getMe()
      .then((data) => {
        if (data.role === 'admin') {
          setUser({ role: 'admin' });
        } else {
          setUser({ role: 'candidate', candidate: data.candidate });
        }
      })
      .catch(() => {
        auth.clearToken();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      loginAdmin,
      loginCandidate,
      registerCandidate,
      logout,
      isAdmin: user?.role === 'admin',
      isCandidate: user?.role === 'candidate',
    }),
    [user, loading, loginAdmin, loginCandidate, registerCandidate, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
