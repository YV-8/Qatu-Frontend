import { Router } from '../../../src/core/router.js';
import { supabase } from '../../../src/core/supabase-client.js';
import { authModel } from '../../../src/models/auth-model.js';
import { session, setSession, clearSession } from '../../../src/viewmodels/session-store.js';
import { createPurchaseConfirmationVm } from '../../../src/viewmodels/purchase-confirmation-vm.js';
import { USER_ROLES } from '../../../src/config/roles.js';

describe('Router & auth guards', () => {
    const originalSignOut = supabase.auth.signOut;

    afterEach(() => {
        supabase.auth.signOut = originalSignOut;
        localStorage.clear();
        sessionStorage.clear();
        clearSession();
        window.history.replaceState(null, '', '/');
    });

    afterAll(async () => {
        await supabase.auth.stopAutoRefresh?.();
    });

    test('logout limpia sesión local e IAM, regresa al catálogo y bloquea rutas privadas al pulsar Back', async () => {
        let iamSignOutCalls = 0;
        supabase.auth.signOut = async () => {
            iamSignOutCalls += 1;
            return { error: null };
        };

        localStorage.setItem('qatu:session', 'legacy-token');
        sessionStorage.setItem('qatu.auth.returnTo', '/orders');
        window.history.replaceState(null, '', '/orders');

        const outlet = document.createElement('div');
        let privateRenderedCount = 0;
        const purchaseVm = createPurchaseConfirmationVm({
            cartViewModel: {
                state: { value: { items: [{ id: 1, quantity: 1 }] } },
                checkout: () => ({ total: 50, itemCount: 1 }),
            },
            model: {
                createIdempotencyKey: () => 'key-1',
                create: async () => ({
                    orderId: 101,
                    status: 'paid',
                    totalAmount: 50,
                    currency: 'USD',
                    items: [{ productId: 1, productName: 'Item', quantity: 1, unitPrice: 50, currency: 'USD' }],
                    createdAt: '2026-11-28T00:00:00Z',
                }),
            },
        });
        await purchaseVm.confirm();
        expect(purchaseVm.state.value.purchase).not.toBeNull();

        setSession({
            token: 'buyer-jwt',
            user: { id: 1, externalId: 'ext-1', name: 'Ana', role: USER_ROLES.BUYER },
        });

        const router = new Router(
            {
                '/': () => document.createElement('catalog-view'),
                '/login': () => document.createElement('login-view'),
                '/orders': {
                    meta: { requiresAuth: true, roles: ['buyer'] },
                    handler: () => {
                        privateRenderedCount += 1;
                        return document.createElement('orders-view');
                    },
                },
            },
            outlet,
            {
                guard: ({ meta }) => {
                    if (!meta) return null;
                    const user = session.user.value;
                    if (!user) return '/login';
                    if (meta.roles?.length && !meta.roles.includes(user.role)) return '/';
                    return null;
                },
            },
        );

        router.start();
        expect(privateRenderedCount).toBe(1);

        await authModel.signOut();
        purchaseVm.reset();
        router.navigate('/', { replace: true });

        expect(iamSignOutCalls).toBe(1);
        expect(session.user.value).toBeNull();
        expect(purchaseVm.state.value.purchase).toBeNull();
        expect(localStorage.getItem('qatu:session')).toBeNull();
        expect(sessionStorage.getItem('qatu.auth.returnTo')).toBeNull();
        expect(window.location.pathname).toBe('/');

        window.history.replaceState(null, '', '/orders');
        window.dispatchEvent(new PopStateEvent('popstate'));

        expect(window.location.pathname).toBe('/login');
        expect(privateRenderedCount).toBe(1);
        expect(outlet.children[0]?.tagName).toBe('LOGIN-VIEW');
    });

    test('un usuario ya autenticado en /login es redirigido fuera de login automáticamente', () => {
        window.history.replaceState(null, '', '/login');
        const outlet = document.createElement('div');
        let loginRendered = 0;

        setSession({
            token: 'buyer-jwt',
            user: { id: 21, externalId: 'ext-21', name: 'Monica', role: USER_ROLES.BUYER },
        });

        const router = new Router(
            {
                '/': () => document.createElement('catalog-view'),
                '/login': {
                    meta: { guestOnly: true },
                    handler: () => {
                        loginRendered += 1;
                        return document.createElement('login-view');
                    },
                },
            },
            outlet,
            {
                guard: ({ meta }) => {
                    if (!meta) return null;
                    const user = session.user.value;
                    if (meta.guestOnly) return user ? '/' : null;
                    return user ? null : '/login';
                },
            },
        );

        router.start();

        expect(window.location.pathname).toBe('/');
        expect(loginRendered).toBe(0);
        expect(outlet.children[0]?.tagName).toBe('CATALOG-VIEW');
    });
});

