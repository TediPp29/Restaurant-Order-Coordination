import { createContext, useContext, useEffect, useState } from 'react';
import { ApiError, apiRequest } from '../services/api.js';
import { loadSession, saveSession, tokenExpiry, validSession } from './session.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [profile, setProfile] = useState(loadSession);

  function logout() {
    saveSession(null);
    setProfile(null);
  }

  useEffect(() => {
    if (!profile) return;
    const timer = setTimeout(() => {
      saveSession(null);
      setProfile(null);
    }, Math.max(0, tokenExpiry(profile.token) - Date.now()));
    return () => clearTimeout(timer);
  }, [profile]);

  async function authenticate(path, { username, password }) {
    const result = await apiRequest(path, {
      method: 'POST',
      body: { username: username.trim(), password },
    });

    if (!validSession(result)) {
      throw new ApiError('Сървърът върна невалидна потребителска сесия.');
    }

    const nextProfile = {
      token: result.token,
      userId: result.userId,
      username: result.username,
      role: result.role,
    };
    saveSession(nextProfile);
    setProfile(nextProfile);
    return nextProfile;
  }

  function login(values) {
    return authenticate('/api/auth/login', values);
  }

  function register(values) {
    return authenticate('/api/auth/register', values);
  }

  return (
    <AuthContext.Provider value={{ profile, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth трябва да се използва в AuthProvider.');
  return context;
}
