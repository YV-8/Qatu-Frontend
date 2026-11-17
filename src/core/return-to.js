const KEY = 'qatu.auth.returnTo';
const AUTH_PATHS = ['/login', '/signup', '/auth'];

function isSafe(path) {
    return typeof path === 'string'
        && path.startsWith('/')
        && !path.startsWith('//')
        && !AUTH_PATHS.some((p) => path.startsWith(p));
}

/**hook del router, ignore auth pages,
 * so the saved page is the last "real" page visited.*/
export function rememberPage(path) {
    if (typeof sessionStorage !== 'undefined' && isSafe(path)) {
        sessionStorage.setItem(KEY, path);
    }
}

/** final login read only once. If there is nothing, return to '/'.*/
export function consumeReturnTo() {
    if (typeof sessionStorage === 'undefined') return '/';
    const path = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return isSafe(path) ? path : '/';
}

/** Clears any stored post-login redirect path (used on logout). */
export function clearRememberedPage() {
    if (typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem(KEY);
    }
}