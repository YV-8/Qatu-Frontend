import axios from 'axios';
import { env } from '../config/env.js';

const client = axios.create({
    baseURL: env.apiBaseUrl,
    headers: { 'Content-Type': 'application/json' },
    timeout: 10000,
});

// El token lo entrega quien maneje la sesión (Supabase), así http-client no depende de él
let getToken = () => null;
let refreshSession = null;
let onSessionExpired = null;
let activeRefreshPromise = null;
let expirationHandled = false;

export function setAuthTokenProvider(fn) {
    getToken = fn;
}

/**
 * Registers centralized 401 lifecycle callbacks without coupling http-client to Supabase or Router.
 */
export function setAuthLifecycleHandlers({ refresh, onExpired } = {}) {
    refreshSession = typeof refresh === 'function' ? refresh : null;
    onSessionExpired = typeof onExpired === 'function' ? onExpired : null;
}

/**
 * Resets the single-fire expiration guard when a fresh session starts.
 */
export function resetAuthLifecycleState() {
    expirationHandled = false;
}

function normalizeHttpError(error) {
    const status = error.response?.status ?? 0;
    const data = error.response?.data;
    const err = new Error(data?.message ?? data?.Message ?? `HTTP ${status}`);
    err.status = status;
    err.code = data?.code ?? data?.Code ?? null; // ej. QUERY_TOO_SHORT
    err.data = data;
    err.canceled = axios.isCancel(error);
    return err;
}

async function runSingleRefresh() {
    if (!refreshSession) return null;
    if (!activeRefreshPromise) {
        activeRefreshPromise = Promise.resolve()
            .then(() => refreshSession())
            .catch(() => null)
            .finally(() => {
                activeRefreshPromise = null;
            });
    }
    return activeRefreshPromise;
}

function notifySessionExpired(normalizedError) {
    if (expirationHandled) return;
    expirationHandled = true;
    Promise.resolve()
        .then(() => onSessionExpired?.(normalizedError))
        .catch(() => {});
}

// Request: agrega el JWT si existe
client.interceptors.request.use((config) => {
    const explicitAuth = config.headers?.Authorization;
    if (explicitAuth) {
        config._hadAuth = true;
        return config;
    }
    const token = getToken();
    if (token) {
        config.headers = config.headers ?? {};
        config.headers.Authorization = `Bearer ${token}`;
        config._hadAuth = true;
    }
    return config;
});

// Response-> centralized 401 silent refresh + single retry, then normalize errors
client.interceptors.response.use(
    (response) => response,
    async (error) => {
        const status = error.response?.status ?? 0;
        const config = error.config;

        if (status === 401 && config?._hadAuth && !config._skipAuthRefresh) {
            if (!config._retriedAfterRefresh) {
                config._retriedAfterRefresh = true;
                const renewedToken = await runSingleRefresh();
                if (renewedToken) {
                    expirationHandled = false;
                    config.headers = config.headers ?? {};
                    config.headers.Authorization = `Bearer ${renewedToken}`;
                    return client.request(config);
                }
            }

            const normalized = normalizeHttpError(error);
            notifySessionExpired(normalized);
            return Promise.reject(normalized);
        }

        return Promise.reject(normalizeHttpError(error));
    },
);

const unwrap = (promise) =>
    promise.then((res) => (res.status === 204 ? null : res.data));

export { client as httpClient };

export const http = {
    get: (path, config) => unwrap(client.get(path, config)),
    post: (path, body, config) => unwrap(client.post(path, body, config)),
    put: (path, body, config) => unwrap(client.put(path, body, config)),
    patch: (path, body, config) => unwrap(client.patch(path, body, config)),
    delete: (path, config) => unwrap(client.delete(path, config)),
};