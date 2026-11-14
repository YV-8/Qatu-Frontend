import { Observable } from '../core/observable.js';
import { setAuthTokenProvider } from '../core/http-client.js';
import { readStorage, writeStorage, removeStorage } from '../utils/local-storage.js';

const STORAGE_KEY = 'qatu:session';

// Active session JWT. null = no session.
let authToken = null;

// null = guest. After login: { id, name, role, ... }
export const session = { user: new Observable(null) };

/** Returns the current JWT (or null) for the http-client interceptor. */
export function getAuthToken() {
    return authToken;
}

/**
 * Persists the session (token + user in localStorage) and publishes the user.
 * Used by the real login and by the GET /me hydration.
 */
export function setSession({ token, user } = {}) {
    authToken = token ?? null;
    if (token && user) writeStorage(STORAGE_KEY, { token, user });
    session.user.set(user ?? null);
}

/** Clears token, storage and in-memory session (logout or 401 from /me). */
export function clearSession() {
    authToken = null;
    removeStorage(STORAGE_KEY);
    session.user.set(null);
}

/** Restores the saved session on app boot (synchronous, no HTTP). */
export function restoreSession() {
    const stored = readStorage(STORAGE_KEY, null);
    if (!stored?.token || !stored?.user) {
        clearSession();
        return null;
    }
    authToken = stored.token;
    session.user.set(stored.user);
    return stored.user;
}

// http-client asks the session for the token on every request (Bearer header).
setAuthTokenProvider(() => authToken);
