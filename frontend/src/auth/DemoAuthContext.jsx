import { createContext, useContext, useState } from 'react';
import { checkDemoCredentials, isKnownDemoProfile } from '../demo/demoAccounts.js';

const SESSION_KEY = 'restora-demo-profile-v1';
const DemoAuthContext = createContext(null);

function loadDemoProfile() {
  try {
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (!saved) return null;
    const profile = JSON.parse(saved);
    if (!isKnownDemoProfile(profile)) return null;
    if (profile.role === 'tablet' && !profile.clientSessionId) {
      const upgraded = { ...profile, clientSessionId: crypto.randomUUID() };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(upgraded));
      return upgraded;
    }
    return profile;
  } catch {
    return null;
  }
}

export function DemoAuthProvider({ children }) {
  const [profile, setProfile] = useState(loadDemoProfile);

  function login(credentials) {
    const account = checkDemoCredentials(credentials);
    const nextProfile = account?.role === 'tablet'
      ? { ...account, clientSessionId: crypto.randomUUID() }
      : account;
    if (!nextProfile) return null;

    sessionStorage.setItem(SESSION_KEY, JSON.stringify(nextProfile));
    setProfile(nextProfile);
    return nextProfile;
  }

  function logout() {
    sessionStorage.removeItem(SESSION_KEY);
    setProfile(null);
  }

  return (
    <DemoAuthContext.Provider value={{ profile, login, logout }}>
      {children}
    </DemoAuthContext.Provider>
  );
}

export function useDemoAuth() {
  const context = useContext(DemoAuthContext);
  if (!context) {
    throw new Error('useDemoAuth трябва да се използва вътре в DemoAuthProvider.');
  }
  return context;
}
