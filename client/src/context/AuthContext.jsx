import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  getProfileRequest,
  loginRequest,
  registerRequest,
  setUnauthorizedHandler,
} from '../services/api';

const TOKEN_KEY = 'token';
const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [loading, setLoading] = useState(true);
  // Tracks session mutations so stale mount validation cannot overwrite a newer login/register
  const sessionGenRef = useRef(0);

  const logout = useCallback(() => {
    sessionGenRef.current += 1;
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  useEffect(() => {
    let active = true;
    const gen = sessionGenRef.current;

    const restoreSession = async () => {
      const savedToken = localStorage.getItem(TOKEN_KEY);
      if (!savedToken) {
        if (active && sessionGenRef.current === gen) setLoading(false);
        return;
      }

      setToken(savedToken);
      try {
        const profile = await getProfileRequest();
        if (active && sessionGenRef.current === gen) {
          setUser(profile);
        }
      } catch (error) {
        if (sessionGenRef.current === gen) {
          if (error.status === 401 || error.status === 403 || error.status === 404) {
            localStorage.removeItem(TOKEN_KEY);
            if (active) {
              setToken(null);
              setUser(null);
            }
          } else {
            console.error('No se pudo validar la sesión:', error);
          }
        }
      } finally {
        if (active && sessionGenRef.current === gen) {
          setLoading(false);
        }
      }
    };

    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const acceptSession = useCallback((session) => {
    sessionGenRef.current += 1;
    localStorage.setItem(TOKEN_KEY, session.token);
    setToken(session.token);
    setUser(session.user);
    setLoading(false);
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