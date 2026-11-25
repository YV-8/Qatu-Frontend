import { http, httpClient, setAuthLifecycleHandlers } from '../../../src/core/http-client.js';
import { supabase } from '../../../src/core/supabase-client.js';
import { authModel } from '../../../src/models/auth-model.js';
import { rememberPage, consumeReturnTo } from '../../../src/core/return-to.js';
import { session, setSession, clearSession } from '../../../src/viewmodels/session-store.js';
import { USER_ROLES } from '../../../src/config/roles.js';

describe('http-client (FE-US-06)', () => {
    const originalAdapter = httpClient.defaults.adapter;
    const originalRefreshSession = supabase.auth.refreshSession;
    const originalSignOut = supabase.auth.signOut;

    afterEach(() => {
        httpClient.defaults.adapter = originalAdapter;
        setAuthLifecycleHandlers({});
        supabase.auth.refreshSession = originalRefreshSession;
        supabase.auth.signOut = originalSignOut;
        sessionStorage.clear();
        clearSession();
    });

    afterAll(async () => {
        await supabase.auth.stopAutoRefresh?.();
    });

    test('ante 401 renueva silenciosamente una sola vez y reintenta peticiones concurrentes sin que el usuario lo note', async () => {
        let refreshCalls = 0;
        let expiredCalls = 0;
        const seenAuthHeaders = [];

        const axios401 = (config, data) => Promise.reject(Object.assign(new Error('401'), {
            isAxiosError: true,
            config,
            response: { status: 401, statusText: 'Unauthorized', headers: {}, config, data },
        }));

        httpClient.defaults.adapter = async (config) => {
            seenAuthHeaders.push({ url: config.url, auth: config.headers?.Authorization });
            if (config.headers?.Authorization === 'Bearer expired-jwt') {
                return axios401(config, { message: 'Token expired' });
            }
            return {
                status: 200,
                statusText: 'OK',
                headers: {},
                config,
                data: { ok: true, url: config.url },
            };
        };

        setAuthLifecycleHandlers({
            refresh: async () => {
                refreshCalls += 1;
                setSession({
                    token: 'fresh-jwt',
                    user: { id: 1, externalId: 'ext-1', name: 'Ana', role: USER_ROLES.BUYER },
                });
                return 'fresh-jwt';
            },
            onExpired: () => {
                expiredCalls += 1;
            },
        });

        setSession({
            token: 'expired-jwt',
            user: { id: 1, externalId: 'ext-1', name: 'Ana', role: USER_ROLES.BUYER },
        });

        const [resA, resB] = await Promise.all([
            http.get('/orders'),
            http.get('/notifications'),
        ]);

        expect(resA).toEqual({ ok: true, url: '/orders' });
        expect(resB).toEqual({ ok: true, url: '/notifications' });
        expect(refreshCalls).toBe(1);
        expect(expiredCalls).toBe(0);
        expect(seenAuthHeaders).toHaveLength(4);
        expect(seenAuthHeaders.filter((item) => item.auth === 'Bearer fresh-jwt')).toHaveLength(2);
    });

    test('un 401 no genera bucles, reintenta una única vez y dispara expiración si vuelve a fallar', async () => {
        let attempts = 0;
        let refreshCalls = 0;
        let expiredCalls = 0;

        httpClient.defaults.adapter = async (config) => {
            attempts += 1;
            return Promise.reject(Object.assign(new Error('401'), {
                isAxiosError: true,
                config,
                response: {
                    status: 401,
                    statusText: 'Unauthorized',
                    headers: {},
                    config,
                    data: { message: 'Still unauthorized' },
                },
            }));
        };

        setAuthLifecycleHandlers({
            refresh: async () => {
                refreshCalls += 1;
                return 'fresh-jwt-still-rejected';
            },
            onExpired: () => {
                expiredCalls += 1;
            },
        });

        setSession({
            token: 'expired-jwt',
            user: { id: 2, externalId: 'ext-2', name: 'Luis', role: USER_ROLES.BUYER },
        });

        await expect(http.get('/orders')).rejects.toMatchObject({ status: 401 });
        await Promise.resolve();

        expect(attempts).toBe(2);
        expect(refreshCalls).toBe(1);
        expect(expiredCalls).toBe(1);
    });

    test('si no se puede renovar, informa, cierra sesión local/IAM y redirige a /login conservando el return path', async () => {
        let iamSignOutCalls = 0;
        const redirected = [];
        supabase.auth.refreshSession = async () => ({
            data: { session: null },
            error: new Error('Refresh token expired'),
        });
        supabase.auth.signOut = async () => {
            iamSignOutCalls += 1;
            return { error: null };
        };

        httpClient.defaults.adapter = async (config) => Promise.reject(Object.assign(new Error('401'), {
            isAxiosError: true,
            config,
            response: {
                status: 401,
                statusText: 'Unauthorized',
                headers: {},
                config,
                data: { message: 'Session expired' },
            },
        }));

        const currentUrl = '/orders?page=2';
        setAuthLifecycleHandlers({
            refresh: () => authModel.refreshSession(),
            onExpired: async () => {
                rememberPage(currentUrl);
                await authModel.signOut({ preserveReturnTo: true });
                redirected.push('/login');
            },
        });

        setSession({
            token: 'expired-jwt',
            user: { id: 3, externalId: 'ext-3', name: 'Sofía', role: USER_ROLES.BUYER },
        });

        await expect(http.get('/orders')).rejects.toMatchObject({ status: 401 });
        await new Promise((resolve) => setTimeout(resolve, 10));

        expect(iamSignOutCalls).toBe(1);
        expect(session.user.value).toBeNull();
        expect(redirected).toEqual(['/login']);
        expect(consumeReturnTo()).toBe('/orders?page=2');
    });
});

