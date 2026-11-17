import { Observable } from '../core/observable.js';
import { setAuthTokenProvider, resetAuthLifecycleState } from '../core/http-client.js';
import { removeStorage } from '../utils/local-storage.js';
import { USER_ROLES } from '../config/roles.js';

const LEGACY_STORAGE_KEY = 'qatu:session';

// null = guest. After login: { id, name, role, token, ... }, in memory only.
export const session = { user: new Observable(null) };

export function getUser() {
    return session.user.value;
}

export function getAuthToken() {
    return getUser()?.token ?? null;
}

export function getBuyerAuthToken() {
    return getUser()?.role === USER_ROLES.SELLER ? getAuthToken() : null;
}

export function setSession({ token, user } = {}) {
    const currentUser = user ? { ...user, token } : null;
    if (currentUser && token) resetAuthLifecycleState();
    session.user.set(currentUser);
    return currentUser;
}

export function clearSession() {
    session.user.set(null);
}

export function clearLegacySession() {
    if (!removeStorage(LEGACY_STORAGE_KEY)) {
        console.warn('Unable to remove the previous session from localStorage.');
    }
}

setAuthTokenProvider(getAuthToken);
