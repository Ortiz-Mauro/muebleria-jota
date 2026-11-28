import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  getProfileRequest,
  loginRequest,
  registerRequest,
} from '../services/api';

const TOKEN_KEY = 'token';
const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      const savedToken = localStorage.getItem(TOKEN_KEY);
      if (!savedToken) {
        if (active) setLoading(false);
        return;
      }

      setToken(savedToken);
      try {
        const profile = await getProfileRequest();
        if (active) setUser(profile);
      } catch (error) {
        if (error.status === 401 || error.status === 403 || error.status === 404) {
          localStorage.removeItem(TOKEN_KEY);
          if (active) {
            setToken(null);
            setUser(null);
          }
        } else {
          console.error('No se pudo validar la sesión:', error);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const acceptSession = useCallback((session) => {
    localStorage.setItem(TOKEN_KEY, session.token);
    setToken(session.token);
    setUser(session.user);
    return session.user;
  }, []);

  const login = useCallback(async (email, password) => {
    const session = await loginRequest(email, password);
    return acceptSession(session);
  }, [acceptSession]);

  const register = useCallback(async (nombre, email, password) => {
    const session = await registerRequest(nombre, email, password);
    return acceptSession(session);
  }, [acceptSession]);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      loading,
      login,
      register,
      logout,
    }),
    [user, token, loading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe utilizarse dentro de un AuthProvider');
  }
  return context;
};