import { http } from '../../../src/core/http-client.js';
import { supabase } from '../../../src/core/supabase-client.js';
import { authModel } from '../../../src/models/auth-model.js';
import { createAuthVm } from '../../../src/viewmodels/auth-vm.js';
import {
    session,
    getUser,
    getAuthToken,
    getBuyerAuthToken,
    setSession,
    clearSession,
    clearLegacySession,
} from '../../../src/viewmodels/session-store.js';

describe('session-store', () => {
    const originalSignIn = supabase.auth.signInWithPassword;
    const originalGet = http.get;

    afterEach(() => {
        supabase.auth.signInWithPassword = originalSignIn;
        http.get = originalGet;
        localStorage.clear();
        clearSession();
    });

    afterAll(async () => {
        await supabase.auth.stopAutoRefresh?.();
    });

    test('el login conserva usuario y token solo en memoria y limpia la sesión anterior', async () => {
        localStorage.setItem('qatu:session', 'old session');
        supabase.auth.signInWithPassword = async () => ({
            data: {
                session: { access_token: 'test-token', user: { id: 'sub-7', email: 'admin@example.test' } },
                user: { id: 'sub-7', email: 'admin@example.test' },
            },
            error: null,
        });
        http.get = async () => ({ userId: 7, displayName: 'Admin', role: 'admin' });

        clearLegacySession();
        expect(localStorage.getItem('qatu:session')).toBeNull();

        const vm = createAuthVm();
        expect(await vm.login({ email: 'admin@example.test', password: 'test' })).toBe(true);
        expect(getUser()?.id).toBe(7);
        expect(getUser()?.role).toBe('admin');
        expect(getUser()?.token).toBe('test-token');
        expect(getAuthToken()).toBe('test-token');
        expect(localStorage.length).toBe(0);

        clearSession();
        expect(getUser()).toBeNull();
        expect(getAuthToken()).toBeNull();
    });

    test('el proveedor de imágenes solo devuelve el token de un vendedor', () => {
        expect(getBuyerAuthToken()).toBeNull();

        setSession({ token: 'buyer-token', user: { role: 'buyer' } });
        expect(getBuyerAuthToken()).toBeNull();
        setSession({ token: 'seller-token', user: { role: 'seller' } });
        expect(getBuyerAuthToken()).toBe('seller-token');
        setSession({ token: 'admin-token', user: { role: 'admin' } });
        expect(getBuyerAuthToken()).toBeNull();
        clearSession();
        expect(getBuyerAuthToken()).toBeNull();
    });

    test('una respuesta de hidratación pendiente no restaura la sesión tras cerrar sesión', async () => {
        supabase.auth.signInWithPassword = async () => ({
            data: {
                session: { access_token: 'test-token', user: { id: 'sub-7', email: 'admin@example.test' } },
                user: { id: 'sub-7', email: 'admin@example.test' },
            },
            error: null,
        });
        let resolveRequest;
        let callCount = 0;
        http.get = () => {
            callCount += 1;
            if (callCount === 1) return Promise.resolve({ userId: 7, role: 'admin' });
            return new Promise((resolve) => {
                resolveRequest = resolve;
            });
        };

        await authModel.login({ email: 'admin@example.test', password: 'test' });
        const hydration = authModel.hydrate();
        clearSession();
        resolveRequest({ userId: 7, role: 'admin' });

        expect(await hydration).toBeNull();
        expect(session.user.value).toBeNull();
        expect(getAuthToken()).toBeNull();
    });
});

