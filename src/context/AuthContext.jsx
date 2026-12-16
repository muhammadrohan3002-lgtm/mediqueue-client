import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { googleLogout } from '@react-oauth/google';
import { apiClient, TOKEN_STORAGE_KEY } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      const token = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (!token) {
        if (active) setLoading(false);
        return;
      }

      try {
        const { data } = await apiClient.get('/auth/me');
        if (active && data?.email) {
          setUser({
            _id: data._id,
            name: data.name,
            email: data.email,
            ...(data.photoURL ? { photoURL: data.photoURL } : {}),
            ...(data.googleId ? { googleId: data.googleId } : {}),
          });
        }
      } catch {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const registerUser = useCallback(async ({ name, email, photoURL, password }) => {
    const { data } = await apiClient.post('/auth/register', {
      name,
      email,
      photoURL,
      password,
    });
    return data;
  }, []);

  const loginUser = useCallback(async ({ email, password }) => {
    const { data } = await apiClient.post('/auth/login', { email, password });
    if (data?.token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    }
    setUser(data.user);
    return data.user;
  }, []);

  const registerWithGoogle = useCallback(async (tokenPayload) => {
    const body =
      typeof tokenPayload === 'string'
        ? { credential: tokenPayload, mode: 'register' }
        : { ...tokenPayload, mode: 'register' };
    const { data } = await apiClient.post('/auth/google', body);
    return data;
  }, []);

  const loginWithGoogle = useCallback(async (tokenPayload) => {
    const body =
      typeof tokenPayload === 'string'
        ? { credential: tokenPayload, mode: 'login' }
        : { ...tokenPayload, mode: 'login' };
    const { data } = await apiClient.post('/auth/google', body);
    if (data?.token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    }
    setUser(data.user);
    return data.user;
  }, []);

  const updateUserProfile = useCallback(async ({ name, photoURL }) => {
    const { data } = await apiClient.patch('/auth/profile', { name, photoURL });
    if (data?.token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    }
    setUser(data.user);
    return data.user;
  }, []);

  const logoutUser = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    try {
      googleLogout();
    } catch {
      // Ignore if Google Identity script is not loaded
    }
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        registerUser,
        registerWithGoogle,
        loginUser,
        loginWithGoogle,
        updateUserProfile,
        logoutUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
