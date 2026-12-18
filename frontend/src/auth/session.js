import { isKnownRole } from './roles.js';

export const SESSION_KEY = 'restora-auth-session-v1';

export function tokenExpiry(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return 0;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    return Number.isFinite(payload.exp) ? payload.exp * 1000 : 0;
  } catch {
    return 0;
  }
}

export function validSession(profile, now = Date.now()) {
  return Boolean(
    profile &&
    typeof profile.token === 'string' &&
    Number.isInteger(profile.userId) && profile.userId > 0 &&
    typeof profile.username === 'string' && profile.username.length > 0 &&
    isKnownRole(profile.role) &&
    tokenExpiry(profile.token) > now
  );
}

export function loadSession() {
  try {
    const session = JSON.parse(sessionStorage.getItem(SESSION_KEY));
    if (validSession(session)) return session;
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Без достъп до sessionStorage входът ще се пази само в паметта.
  }
  return null;
}

export function saveSession(profile) {
  try {
    if (profile) sessionStorage.setItem(SESSION_KEY, JSON.stringify(profile));
    else sessionStorage.removeItem(SESSION_KEY);
  } catch {
  }
}
