import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import axios from '../config/axiosConfig';
import toast from 'react-hot-toast';

// ── helpers ──────────────────────────────────────────────────────────
const getToken  = () => localStorage.getItem('accessToken');
const saveTokens = (access) => {
  localStorage.setItem('accessToken', access);
};
const clearTokens = () => {
  localStorage.removeItem('accessToken');
};

const getTokenExpiry = (token) => {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.exp || 0;
  } catch {
    return 0;
  }
};

const isTokenExpiringSoon = (token, thresholdSeconds = 120) => {
  const exp = getTokenExpiry(token);
  return exp > 0 && exp - Date.now() / 1000 < thresholdSeconds;
};

// ── context ───────────────────────────────────────────────────────────
const AuthContext = createContext();

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);
  // Use a ref to track if a refresh is already in progress
  // so multiple simultaneous 401s don't all try to refresh at once
  const refreshingRef = useRef(false);

  // ── silent token refresh ─────────────────────────────────────────
  const silentRefresh = useCallback(async () => {
    if (refreshingRef.current) return false;
    // Don't attempt refresh if there's no access token — the user has been
    // logged out (idle or manual) and the cookie should also be gone.
    if (!getToken()) return false;
    refreshingRef.current = true;
    try {
      const { data } = await axios.post('/api/auth/refresh-token', {}, { withCredentials: true });
      const newAccess = data.data.accessToken;
      saveTokens(newAccess);
      axios.defaults.headers.common['Authorization'] = `Bearer ${newAccess}`;
      return true;
    } catch {
      return false;
    } finally {
      refreshingRef.current = false;
    }
  }, []);

  // ── fetch current user from server ───────────────────────────────
  const fetchUser = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }

    // Proactively refresh if the access token is about to expire
    if (isTokenExpiringSoon(token)) {
      const refreshed = await silentRefresh();
      if (!refreshed) {
        clearTokens();
        setUser(null);
        setLoading(false);
        return;
      }
    }

    // Ensure axios has the latest token header
    axios.defaults.headers.common['Authorization'] = `Bearer ${getToken()}`;

    try {
      const { data } = await axios.get('/api/auth/me');
      setUser(data.data.user);
    } catch (error) {
      console.error('Failed to fetch user:', error);
      clearTokens();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [silentRefresh]);

  // Run on mount
  useEffect(() => { fetchUser(); }, [fetchUser]);

  // ── proactive token refresh every 13 minutes ──────────────────────
  // JWT expires in 15m — refresh at 13m so there's always a valid token.
  // This prevents ANY page from suddenly getting 401 errors while the
  // user is actively working.
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(async () => {
      const token = getToken();
      if (token && isTokenExpiringSoon(token, 180)) {
        await silentRefresh();
      }
    }, 60 * 1000); // check every 60 seconds
    return () => clearInterval(interval);
  }, [user, silentRefresh]);

  // ── idle auto-logout ─────────────────────────────────────────────
  const IDLE_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
  useEffect(() => {
    if (!user) return;
    let idleTimer;
    const resetTimer = () => {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(async () => {
        // Call the backend logout endpoint to clear the httpOnly refreshToken cookie.
        // Without this, the refresh cookie survives and silentRefresh() immediately
        // re-authenticates the user after the idle logout — making it appear as if
        // the logout never happened.
        try { await axios.post('/api/auth/logout', {}, { withCredentials: true }); } catch { /* ignore */ }
        clearTokens();
        setUser(null);
        delete axios.defaults.headers.common['Authorization'];
        toast('Logged out due to inactivity.', { icon: '⏱️' });
        window.location.href = '/login';
      }, IDLE_TIMEOUT_MS);
    };
    const events = ['mousemove','keydown','mousedown','touchstart','scroll','click'];
    events.forEach(e => window.addEventListener(e, resetTimer, { passive: true }));
    resetTimer();
    return () => {
      clearTimeout(idleTimer);
      events.forEach(e => window.removeEventListener(e, resetTimer));
    };
  }, [user]);

  // ── login ─────────────────────────────────────────────────────────
  const login = async (email, password) => {
    try {
      const { data } = await axios.post('/api/auth/login', { email, password });
      const { user: userData, accessToken, requiresGuideVerification } = data.data;
      saveTokens(accessToken);
      axios.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
      setUser(userData);

      if (requiresGuideVerification) {
        toast(data.message, { icon: '⚠️' });
      } else {
        toast.success('Login successful!');
      }

      return userData;
    } catch (error) {
      throw error;
    }
  };

  // ── register ──────────────────────────────────────────────────────
  const register = async (userData) => {
    try {
      const { data } = await axios.post('/api/auth/register', userData);
      toast.success(data.message);
      return data;
    } catch (error) {
      const message = error.response?.data?.message || 'Registration failed';
      toast.error(message);
      throw error;
    }
  };

  // ── logout ────────────────────────────────────────────────────────
  const logout = async () => {
    try {
      await axios.post('/api/auth/logout').catch(() => {});
    } finally {
      clearTokens();
      setUser(null);
      delete axios.defaults.headers.common['Authorization'];
      toast.success('Logged out successfully');
    }
  };

  // ── helpers ───────────────────────────────────────────────────────
  const resendVerification = async (email) => {
    try {
      const { data } = await axios.post('/api/auth/resend-verification', { email });
      toast.success(data.message);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to resend verification');
      throw error;
    }
  };

  const updateUser = (updatedUserData) => {
    setUser(updatedUserData);
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      login,
      register,
      logout,
      resendVerification,
      refetchUser: fetchUser,
      updateUser,
    }}>
      {children}
    </AuthContext.Provider>
  );
};