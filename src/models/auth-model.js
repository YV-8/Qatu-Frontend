import { http } from '../core/http-client.js';
import { setSession, clearSession, getAuthToken, session } from '../viewmodels/session-store.js';
import { USER_ROLES } from '../config/roles.js';

export const DEMO_ACCOUNTS = Object.freeze([
    Object.freeze({
        id: 1,
        name: 'Comprador Qatu',
        identifier: 'comprador@qatu.demo',
        password: 'comprador123',
        role: USER_ROLES.BUYER,
    }),
    Object.freeze({
        id: 2,
        name: 'Vendedor Qatu',
        identifier: 'vendedor@qatu.demo',
        password: 'vendedor123',
        role: USER_ROLES.SELLER,
    }),
    Object.freeze({
        id: 3,
        name: 'Administrador Qatu',
        identifier: 'admin@qatu.demo',
        password: 'admin123',
        role: USER_ROLES.ADMIN,
    }),
]);

function requiredText(value, label) {
    const text = String(value ?? '').trim();
    if (!text) throw new Error(`${label} is required.`);
    return text;
}

/**
 * Normaliza los errores del pipeline de auth.
 * Envelopes: 401/403 -> { error: { code, message, requestId } }; controllers -> { code, message }.
 */
function toAuthError(error) {
    const body = error?.data ?? null;
    const status = error?.status ?? 0;
    const code = body?.error?.code ?? body?.code ?? error?.code ?? null;
    const message = body?.error?.message
        ?? body?.message
        ?? (status === 401
            ? 'Invalid email or password.'
            : status === 0
                ? 'Unable to reach the server. Please try again.'
                : `Request failed (${status}).`);
    const normalized = new Error(message);
    normalized.code = code;
    normalized.status = status;
    return normalized;
}

export const authModel = {
    /**
     * Login real: POST /auth/login { email, password } -> { token, user }.
     * Persiste la sesión (JWT en localStorage + token para el interceptor).
     * @returns {Promise<Object>} El usuario de la respuesta.
     */
    async login(credentials = {}) {
        const email = requiredText(credentials.email ?? credentials.identifier, 'Email');
        const password = requiredText(credentials.password, 'Password');

        let data;
        try {
            data = await http.post('/auth/login', { email, password });
        } catch (error) {
            throw toAuthError(error);
        }

        const token = data?.token;
        const user = data?.user;
        if (!token || !user) {
            throw new Error('Login failed: the server response was incomplete.');
        }

        setSession({ token, user });
        return user;
    },

    /**
     * /auth/register does not exist in the backend yet (out of scope for
     * FE-US-20); the current demo sign-up is kept so the existing flow works.
     */
    register(credentials = {}) {
        const name = requiredText(credentials.name, 'Name');
        requiredText(credentials.email, 'Email');
        requiredText(credentials.password, 'Password');
        return { id: 1, name, role: USER_ROLES.BUYER };
    },

    /**
     * Hidratación de sesión al arrancar: GET /me con el Bearer guardado.
     * 401 -> limpia la sesión; sin red o error de servidor -> conserva la sesión cacheada.
     */
    async hydrate() {
        if (!getAuthToken()) return null;
        try {
            const me = await http.get('/me');
            const current = session.user.value ?? {};
            const user = {
                ...current,
                id: me?.userId ?? current.id,
                name: me?.displayName ?? current.name,
                role: me?.role ?? current.role,
            };
            setSession({ token: getAuthToken(), user });
            return user;
        } catch (error) {
            if (error?.status === 401) {
                clearSession();
                return null;
            }
            return session.user.value;
        }
    },
};
