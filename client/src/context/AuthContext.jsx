import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi, tokenStore } from '../services/api';
import { disconnectSocket } from '../services/socket';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tokenStore.get()) {
      setLoading(false);
      return;
    }
    authApi
      .me()
      .then(({ user }) => setUser(user))
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false));
  }, []);

  const saveSession = useCallback(({ user, token }) => {
    tokenStore.set(token);
    setUser(user);
  }, []);

  const login = useCallback(async (payload) => {
    const data = await authApi.login(payload);
    saveSession(data);
    return data.user;
  }, [saveSession]);

  const register = useCallback(async (payload) => {
    const data = await authApi.register(payload);
    saveSession(data);
    return data.user;
  }, [saveSession]);

  const updateUser = useCallback((next) => setUser(next), []);

  const logout = useCallback(() => {
    disconnectSocket();
    tokenStore.clear();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, updateUser, isAuthenticated: !!user }),
    [user, loading, login, register, logout, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
