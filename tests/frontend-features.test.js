import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

function createDomStubs() {
    class MockElement {
        constructor(tagName) {
            this.tagName = String(tagName).toUpperCase();
            this.children = [];
            this.attributes = new Map();
            this.listeners = new Map();
            this.style = {};
            this.className = '';
            this.type = '';
            this.innerHTML = '';
            this.textContent = '';
            this.slot = '';
        }

        append(...nodes) {
            for (const node of nodes) {
                if (typeof node === 'object' && node !== null) {
                    node.parentNode = this;
                }
                this.children.push(node);
            }
        }

        replaceChildren(...nodes) {
            this.children = [];
            this.append(...nodes);
        }

        remove() {
            if (!this.parentNode) return;
            this.parentNode.children = this.parentNode.children.filter((child) => child !== this);
            this.parentNode = null;
        }

        setAttribute(name, value) {
            this.attributes.set(name, String(value));
        }

        getAttribute(name) {
            return this.attributes.get(name) ?? null;
        }

        addEventListener(type, handler) {
            if (!this.listeners.has(type)) this.listeners.set(type, []);
            this.listeners.get(type).push(handler);
        }

        dispatchEvent(event) {
            const handlers = this.listeners.get(event.type) ?? [];
            for (const handler of handlers) {
                handler(event);
            }
            return true;
        }

        click() {
            return this.dispatchEvent({ type: 'click' });
        }
    }

    globalThis.CSSStyleSheet = class {
        replaceSync() {}
    };
    globalThis.CustomEvent = class {
        constructor(type, init = {}) {
            this.type = type;
            this.detail = init.detail;
        }
    };
    globalThis.document = {
        documentElement: { dataset: {} },
        createElement: (tag) => new MockElement(tag),
    };
    return { MockElement };
}

const { MockElement } = createDomStubs();

const viteWithClientId = await createServer({
    configFile: false,
    envDir: false,
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    define: {
        'import.meta.env': JSON.stringify({
            VITE_APP_ENV: 'test',
            VITE_API_BASE_URL: 'http://localhost',
            VITE_SUPABASE_URL: 'http://localhost',
            VITE_SUPABASE_ANON_KEY: 'test',
            VITE_SUPABASE_STORAGE_BUCKET: 'test',
            VITE_GOOGLE_CLIENT_ID: 'client-123.apps.googleusercontent.com',
        }),
    },
});
after(() => viteWithClientId.close());

const {
    mountGoogleSignInButton,
    resetGoogleIdentityState,
} = await viteWithClientId.ssrLoadModule('/src/core/google-identity.js');

const { createPasswordField } = await viteWithClientId.ssrLoadModule('/src/core/password-field.js');
const { http } = await viteWithClientId.ssrLoadModule('/src/core/http-client.js');
const { supabase } = await viteWithClientId.ssrLoadModule('/src/core/supabase-client.js');
const { authModel } = await viteWithClientId.ssrLoadModule('/src/models/auth-model.js');
const { createNavbarVm } = await viteWithClientId.ssrLoadModule('/src/viewmodels/navbar-vm.js');
const { productModel, invalidateOwnProductsCache } =
    await viteWithClientId.ssrLoadModule('/src/models/product-model.js');
const { productsService } = await viteWithClientId.ssrLoadModule('/src/models/products-service.js');
const { sellerProductsModel } =
    await viteWithClientId.ssrLoadModule('/src/models/seller-products-model.js');
const { session, setSession, clearSession } =
    await viteWithClientId.ssrLoadModule('/src/viewmodels/session-store.js');
const { USER_ROLES } = await viteWithClientId.ssrLoadModule('/src/config/roles.js');

globalThis.window = {
    location: { pathname: '/', search: '', hash: '', origin: 'http://localhost:5173' },
    addEventListener() {},
    setInterval: (...args) => globalThis.setInterval(...args),
    clearInterval: (...args) => globalThis.clearInterval(...args),
};

after(async () => {
    await supabase.auth.stopAutoRefresh?.();
    delete globalThis.window;
});

test('google-identity inicializa google.accounts.id una sola vez aunque se monte en login y signup', async () => {
    resetGoogleIdentityState();
    let initializeCalls = 0;
    let renderCalls = 0;
    let lastInitConfig = null;

    globalThis.window.google = {
        accounts: {
            id: {
                initialize(config) {
                    initializeCalls += 1;
                    lastInitConfig = config;
                },
                renderButton() {
                    renderCalls += 1;
                },
            },
        },
    };

    const loginContainer = new MockElement('div');
    const signupContainer = new MockElement('div');
    const received = [];

    await mountGoogleSignInButton(loginContainer, (payload) => received.push({ view: 'login', ...payload }));
    await mountGoogleSignInButton(signupContainer, (payload) => received.push({ view: 'signup', ...payload }));

    assert.equal(initializeCalls, 1);
    assert.equal(renderCalls, 2);

    lastInitConfig.callback({ credential: 'id-token-xyz' });
    assert.equal(received.length, 1);
    assert.equal(received[0].view, 'signup');
    assert.equal(received[0].token, 'id-token-xyz');
    assert.ok(received[0].nonce.length > 0);
});

test('cuando no hay VITE_GOOGLE_CLIENT_ID se usa el fallback OAuth de Supabase sin inicializar GIS', async () => {
    const viteNoGis = await createServer({
        configFile: false,
        envDir: false,
        optimizeDeps: { noDiscovery: true },
        server: { middlewareMode: true, hmr: false, ws: false, watch: null },
        define: {
            'import.meta.env': JSON.stringify({
                VITE_APP_ENV: 'test',
                VITE_API_BASE_URL: 'http://localhost',
                VITE_SUPABASE_URL: 'http://localhost',
                VITE_SUPABASE_ANON_KEY: 'test',
                VITE_SUPABASE_STORAGE_BUCKET: 'test',
                VITE_GOOGLE_CLIENT_ID: '',
            }),
        },
    });

    try {
        const {
            mountGoogleSignInButton: mountNoGis,
            bindGoogleAuth: bindNoGis,
        } = await viteNoGis.ssrLoadModule('/src/core/google-identity.js');

        const mounted = await mountNoGis(new MockElement('div'), () => {});
        assert.equal(mounted, false);

        const view = new MockElement('login-view');
        view.setAuthState = () => {};
        let oauthCalls = 0;
        const authVm = {
            state: { value: { status: 'idle', error: null } },
            signInWithGoogle: async () => { oauthCalls += 1; },
        };

        bindNoGis({ view, authVm, onSuccess: () => {} });
        await view.dispatchEvent(new globalThis.CustomEvent('google-submit'));
        assert.equal(oauthCalls, 1);
    } finally {
        await viteNoGis.close();
    }
});

test('el campo de contraseña alterna visibilidad entre oculta y texto plano', () => {
    const { wrapper, input } = createPasswordField({ id: 'test-pw' });
    const toggle = wrapper.children[1];

    assert.equal(input.type, 'password');
    assert.equal(toggle.getAttribute('aria-pressed'), 'false');
    assert.equal(toggle.getAttribute('aria-label'), 'Show password');

    toggle.click();
    assert.equal(input.type, 'text');
    assert.equal(toggle.getAttribute('aria-pressed'), 'true');
    assert.equal(toggle.getAttribute('aria-label'), 'Hide password');

    toggle.click();
    assert.equal(input.type, 'password');
    assert.equal(toggle.getAttribute('aria-pressed'), 'false');
    assert.equal(toggle.getAttribute('aria-label'), 'Show password');
});

test('el catálogo cachea el 403 de /seller/products para no repetir errores en consola', async (t) => {
    const originalGet = http.get;
    const originalList = productsService.list;
    invalidateOwnProductsCache();

    let sellerProductsCalls = 0;
    http.get = async (path) => {
        if (path === '/seller/products') {
            sellerProductsCalls += 1;
            const err = new Error('Forbidden');
            err.status = 403;
            throw err;
        }
        return [];
    };
    productsService.list = async () => ({
        items: [{ id: '1', name: 'Aguayo', price: 25, stock: 3 }],
        total: 1,
    });

    t.after(() => {
        http.get = originalGet;
        productsService.list = originalList;
        invalidateOwnProductsCache();
        clearSession();
    });

    setSession({
        token: 'seller-jwt',
        user: { id: 9, externalId: 'ext-marce', name: 'Marce', role: USER_ROLES.SELLER },
    });

    const first = await productModel.list({ page: 1, pageSize: 12 });
    const second = await productModel.list({ page: 1, pageSize: 12 });

    assert.equal(first.items.length, 1);
    assert.equal(second.items.length, 1);
    assert.equal(sellerProductsCalls, 1);
});

test('sellerProductsModel devuelve vacío ante 403 sin exponer productos hardcodeados', async (t) => {
    const originalGet = http.get;
    http.get = async () => {
        const err = new Error('Forbidden');
        err.status = 403;
        throw err;
    };
    t.after(() => {
        http.get = originalGet;
    });

    const items = await sellerProductsModel.list();
    assert.deepEqual(items, []);
});

test('el navbar prioriza el nombre real del perfil de Supabase por encima del prefijo del correo', async (t) => {
    const originalGet = http.get;
    const originalSignIn = supabase.auth.signInWithPassword;

    supabase.auth.signInWithPassword = async () => ({
        data: {
            session: {
                access_token: 'jwt-real-name',
                user: {
                    id: 'sub-99',
                    email: 'marce@qatu.com',
                    user_metadata: { full_name: 'Marcela Perez' },
                },
            },
            user: {
                id: 'sub-99',
                email: 'marce@qatu.com',
                user_metadata: { full_name: 'Marcela Perez' },
            },
        },
        error: null,
    });
    http.get = async () => ({
        userId: 99,
        displayName: 'marce',
        role: 'Seller',
    });

    t.after(() => {
        http.get = originalGet;
        supabase.auth.signInWithPassword = originalSignIn;
        clearSession();
    });

    const navbarVm = createNavbarVm();
    await authModel.login({ email: 'marce@qatu.com', password: 'secret' });

    assert.equal(navbarVm.state.value.isAuthenticated, true);
    assert.equal(navbarVm.state.value.userName, 'Marcela Perez');
    assert.equal(navbarVm.state.value.role, 'seller');
    navbarVm.dispose();
});

test('logout limpia sesión local e IAM, regresa al catálogo y bloquea rutas privadas al pulsar Back', async (t) => {
    const originalSignOut = supabase.auth.signOut;
    const originalStorage = globalThis.localStorage;
    const originalSessionStorage = globalThis.sessionStorage;
    const originalWindow = globalThis.window;

    let iamSignOutCalls = 0;
    supabase.auth.signOut = async () => {
        iamSignOutCalls += 1;
        return { error: null };
    };

    const localMap = new Map([['qatu:session', 'legacy-token']]);
    const sessionMap = new Map([['qatu.auth.returnTo', '/orders']]);
    globalThis.localStorage = {
        getItem: (k) => (localMap.has(k) ? localMap.get(k) : null),
        setItem: (k, v) => localMap.set(k, String(v)),
        removeItem: (k) => localMap.delete(k),
        clear: () => localMap.clear(),
    };
    globalThis.sessionStorage = {
        getItem: (k) => (sessionMap.has(k) ? sessionMap.get(k) : null),
        setItem: (k, v) => sessionMap.set(k, String(v)),
        removeItem: (k) => sessionMap.delete(k),
    };

    let currentPath = '/orders';
    const historyCalls = [];
    const popstateHandlers = [];
    globalThis.window = {
        location: {
            get pathname() { return currentPath; },
            search: '',
            hash: '',
            origin: 'http://localhost:5173',
        },
        history: {
            pushState: (_s, _t, path) => { currentPath = path; historyCalls.push({ method: 'push', path }); },
            replaceState: (_s, _t, path) => { currentPath = path; historyCalls.push({ method: 'replace', path }); },
        },
        addEventListener: (type, fn) => { if (type === 'popstate') popstateHandlers.push(fn); },
        dispatchEvent: () => true,
        setInterval: (...args) => globalThis.setInterval(...args),
        clearInterval: (...args) => globalThis.clearInterval(...args),
    };

    t.after(() => {
        supabase.auth.signOut = originalSignOut;
        globalThis.localStorage = originalStorage;
        globalThis.sessionStorage = originalSessionStorage;
        globalThis.window = originalWindow;
        clearSession();
    });

    const { Router } = await viteWithClientId.ssrLoadModule('/src/core/router.js');
    const { createPurchaseConfirmationVm } =
        await viteWithClientId.ssrLoadModule('/src/viewmodels/purchase-confirmation-vm.js');

    const outlet = new MockElement('div');
    let privateRenderedCount = 0;
    const purchaseVm = createPurchaseConfirmationVm({
        cartViewModel: { checkout: () => ({ total: 50, itemCount: 1 }) },
    });
    purchaseVm.confirm();
    assert.ok(purchaseVm.state.value.purchase !== null);

    setSession({
        token: 'buyer-jwt',
        user: { id: 1, externalId: 'ext-1', name: 'Ana', role: USER_ROLES.BUYER },
    });

    const router = new Router(
        {
            '/': () => new MockElement('catalog-view'),
            '/login': () => new MockElement('login-view'),
            '/orders': {
                meta: { requiresAuth: true, roles: ['buyer'] },
                handler: () => {
                    privateRenderedCount += 1;
                    return new MockElement('orders-view');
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

    const originalAddDocListener = globalThis.document.addEventListener;
    globalThis.document.addEventListener = () => {};
    router.start();
    globalThis.document.addEventListener = originalAddDocListener;
    assert.equal(privateRenderedCount, 1);

    await authModel.signOut();
    purchaseVm.reset();
    router.navigate('/', { replace: true });

    assert.equal(iamSignOutCalls, 1);
    assert.equal(session.user.value, null);
    assert.equal(purchaseVm.state.value.purchase, null);
    assert.equal(localMap.has('qatu:session'), false);
    assert.equal(sessionMap.has('qatu.auth.returnTo'), false);
    assert.equal(currentPath, '/');

    // Simula el botón "Back" del navegador volviendo a /orders tras cerrar sesión
    currentPath = '/orders';
    for (const handler of popstateHandlers) handler();

    assert.equal(currentPath, '/login');
    assert.equal(privateRenderedCount, 1);
    assert.equal(outlet.children[0]?.tagName, 'LOGIN-VIEW');
});

test('admin sales model reads OData order metrics and normalizes items', async (t) => {
    const { adminSalesModel, ADMIN_SALES_URL } =
        await viteWithClientId.ssrLoadModule('/src/models/admin-sales-model.js');
    const originalGet = http.get;
    http.get = async (path) => {
        assert.equal(path, ADMIN_SALES_URL);
        return {
            value: [{
                orderId: 10,
                buyerId: 'buyer-1',
                status: 'Paid',
                totalAmount: '243.5',
                createdAt: '2026-11-26T10:08:18Z',
                updatedAt: '2026-11-26T10:08:20Z',
                items: [{
                    productId: 1,
                    productName: 'Café de los Yungas',
                    quantity: 2,
                    unitPrice: 58.5,
                    currency: 'USD',
                }],
            }],
        };
    };
    t.after(() => { http.get = originalGet; });

    const orders = await adminSalesModel.list();

    assert.equal(ADMIN_SALES_URL, '/admin/metrics/orders');
    assert.equal(orders[0].status, 'paid');
    assert.equal(orders[0].totalAmount, 243.5);
    assert.equal(orders[0].items[0].quantity, 2);
});

test('admin sales analytics filter dates and rank only paid products', async () => {
    const { createAdminSalesVm } =
        await viteWithClientId.ssrLoadModule('/src/viewmodels/admin-sales-vm.js');
    const item = (productId, productName, quantity, unitPrice) => ({
        productId, productName, quantity, unitPrice, currency: 'USD',
    });
    const vm = createAdminSalesVm({
        model: {
            list: async () => [
                {
                    orderId: 1,
                    status: 'paid',
                    totalAmount: 100,
                    createdAt: '2026-11-20T10:00:00Z',
                    items: [item(1, 'Coffee', 2, 50)],
                },
                {
                    orderId: 2,
                    status: 'paid',
                    totalAmount: 75,
                    createdAt: '2026-11-21T10:00:00Z',
                    items: [item(2, 'Scarf', 1, 75)],
                },
                {
                    orderId: 3,
                    status: 'cancelled',
                    totalAmount: 1000,
                    createdAt: '2026-11-21T11:00:00Z',
                    items: [item(1, 'Coffee', 20, 50)],
                },
            ],
        },
    });

    await vm.load();
    vm.setFilters({ startDate: '2026-11-21', endDate: '2026-11-21' });

    assert.equal(vm.state.value.orders.length, 2);
    assert.equal(vm.state.value.summary.totalRevenue, 75);
    assert.equal(vm.state.value.summary.soldUnits, 1);
    assert.deepEqual(
        vm.state.value.summary.topProducts.map((product) => product.productName),
        ['Scarf'],
    );
});

test('FE-US-06: ante 401 renueva silenciosamente una sola vez y reintenta peticiones concurrentes sin que el usuario lo note', async (t) => {
    const { httpClient, setAuthLifecycleHandlers } =
        await viteWithClientId.ssrLoadModule('/src/core/http-client.js');
    const originalAdapter = httpClient.defaults.adapter;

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
        onExpired: () => { expiredCalls += 1; },
    });

    t.after(() => {
        httpClient.defaults.adapter = originalAdapter;
        setAuthLifecycleHandlers({});
        clearSession();
    });

    setSession({
        token: 'expired-jwt',
        user: { id: 1, externalId: 'ext-1', name: 'Ana', role: USER_ROLES.BUYER },
    });

    const [resA, resB] = await Promise.all([
        http.get('/orders'),
        http.get('/notifications'),
    ]);

    assert.deepEqual(resA, { ok: true, url: '/orders' });
    assert.deepEqual(resB, { ok: true, url: '/notifications' });
    assert.equal(refreshCalls, 1);
    assert.equal(expiredCalls, 0);
    assert.equal(seenAuthHeaders.length, 4);
    assert.equal(seenAuthHeaders.filter((item) => item.auth === 'Bearer fresh-jwt').length, 2);
});

test('FE-US-06: un 401 no genera bucles, reintenta una única vez y dispara expiración si vuelve a fallar', async (t) => {
    const { httpClient, setAuthLifecycleHandlers } =
        await viteWithClientId.ssrLoadModule('/src/core/http-client.js');
    const originalAdapter = httpClient.defaults.adapter;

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

    t.after(() => {
        httpClient.defaults.adapter = originalAdapter;
        setAuthLifecycleHandlers({});
        clearSession();
    });

    setSession({
        token: 'expired-jwt',
        user: { id: 2, externalId: 'ext-2', name: 'Luis', role: USER_ROLES.BUYER },
    });

    await assert.rejects(
        () => http.get('/orders'),
        (err) => err?.status === 401,
    );
    await Promise.resolve();

    assert.equal(attempts, 2);
    assert.equal(refreshCalls, 1);
    assert.equal(expiredCalls, 1);
});

test('FE-US-06: si no se puede renovar, informa, cierra sesión local/IAM y redirige a /login conservando el return path', async (t) => {
    const { httpClient, setAuthLifecycleHandlers } =
        await viteWithClientId.ssrLoadModule('/src/core/http-client.js');
    const { rememberPage, consumeReturnTo } =
        await viteWithClientId.ssrLoadModule('/src/core/return-to.js');

    const originalAdapter = httpClient.defaults.adapter;
    const originalRefreshSession = supabase.auth.refreshSession;
    const originalSignOut = supabase.auth.signOut;
    const originalSessionStorage = globalThis.sessionStorage;

    const sessionMap = new Map();
    globalThis.sessionStorage = {
        getItem: (k) => (sessionMap.has(k) ? sessionMap.get(k) : null),
        setItem: (k, v) => sessionMap.set(k, String(v)),
        removeItem: (k) => sessionMap.delete(k),
    };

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

    t.after(() => {
        httpClient.defaults.adapter = originalAdapter;
        setAuthLifecycleHandlers({});
        supabase.auth.refreshSession = originalRefreshSession;
        supabase.auth.signOut = originalSignOut;
        globalThis.sessionStorage = originalSessionStorage;
        clearSession();
    });

    setSession({
        token: 'expired-jwt',
        user: { id: 3, externalId: 'ext-3', name: 'Sofía', role: USER_ROLES.BUYER },
    });

    await assert.rejects(() => http.get('/orders'), (err) => err?.status === 401);
    await new Promise((resolve) => setTimeout(resolve, 10));

    assert.equal(iamSignOutCalls, 1);
    assert.equal(session.user.value, null);
    assert.deepEqual(redirected, ['/login']);
    assert.equal(consumeReturnTo(), '/orders?page=2');
});

test('FE-US-08: sellerRequestVm valida descripción obligatoria y no envía si es inválida', async (t) => {
    const originalPost = http.post;
    let postCalls = 0;
    http.post = async () => {
        postCalls += 1;
        return {};
    };
    t.after(() => {
        http.post = originalPost;
        clearSession();
    });

    setSession({
        token: 'buyer-jwt',
        user: { id: 10, externalId: 'ext-10', name: 'Camila', email: 'camila@qatu.bo', role: USER_ROLES.BUYER },
    });

    const { createSellerRequestVm, SELLER_REQUEST_VM_STATUS } =
        await viteWithClientId.ssrLoadModule('/src/viewmodels/seller-request-vm.js');

    const vm = createSellerRequestVm();
    assert.equal(vm.state.value.applicantName, 'Camila');

    // Teléfono vacío, URL sin http(s):// ni descripción -> rechaza; título vacío sí es válido
    const invalidOk = await vm.submit({
        title: '',
        phoneNumber: '',
        socialNetworks: [
            { name: 'Instagram', url: '' },
            { name: 'Facebook', url: 'example.com' },
            { name: 'TikTok', url: 'ftp://bad.com' },
        ],
        description: '   ',
    });
    assert.equal(invalidOk, false);
    assert.equal(vm.state.value.status, SELLER_REQUEST_VM_STATUS.ERROR);
    assert.equal(vm.state.value.titleError, null);
    assert.ok(vm.state.value.phoneError);
    assert.equal(vm.state.value.socialErrors[0], null);
    assert.match(vm.state.value.socialErrors[1], /http:\/\/ or https:\/\//i);
    assert.match(vm.state.value.socialErrors[2], /http:\/\/ or https:\/\//i);
    assert.ok(vm.state.value.fieldError);
    assert.equal(postCalls, 0);

    // Título demasiado corto (si el usuario sí escribió algo < 3 chars) y descripción corta
    const shortOk = await vm.submit({
        title: 'Ab',
        phoneNumber: '+591 70000000',
        socialNetworks: [
            { name: 'Instagram', url: 'https://instagram.com/camila' },
            { name: 'Facebook', url: '' },
            { name: 'X', url: 'http://x.com/camila' },
        ],
        description: 'Too short',
    });
    assert.equal(shortOk, false);
    assert.ok(vm.state.value.titleError);
    assert.equal(vm.state.value.phoneError, null);
    assert.deepEqual(vm.state.value.socialErrors, [null, null, null]);
    assert.ok(vm.state.value.fieldError);
    assert.equal(postCalls, 0);

    vm.dispose();
});

test('FE-US-08: si el título va vacío usa el nombre del usuario, valida URLs http(s) y muestra Send en perfil', async (t) => {
    const originalPost = http.post;
    const originalGet = http.get;
    const sentBodies = [];

    http.post = async (path, body) => {
        sentBodies.push({ path, body });
        return {
            id: 77,
            title: body.title,
            phoneNumber: body.phoneNumber,
            socialNetworks: body.socialNetworks,
            description: body.description,
            status: 'PENDING',
            dateRequest: '2026-11-18T19:00:00Z',
        };
    };
    http.get = async (path) => {
        if (path === '/seller-requests/mine') {
            return {
                id: 77,
                phoneNumber: '+591 71111111',
                socialNetworks: [{ name: 'Instagram', url: 'https://instagram.com/mateo' }],
                description: 'Textiles andean craft',
                status: 'PENDING',
            };
        }
        return [];
    };

    const { resetSellerRequestCache, SELLER_REQUEST_STATUS } =
        await viteWithClientId.ssrLoadModule('/src/models/seller-request-model.js');
    const { createSellerRequestVm, SELLER_REQUEST_VM_STATUS } =
        await viteWithClientId.ssrLoadModule('/src/viewmodels/seller-request-vm.js');
    const { createProfileVm } =
        await viteWithClientId.ssrLoadModule('/src/viewmodels/profile-vm.js');

    t.after(() => {
        http.post = originalPost;
        http.get = originalGet;
        resetSellerRequestCache();
        clearSession();
    });

    setSession({
        token: 'buyer-jwt',
        user: { id: 11, externalId: 'ext-11', name: 'Mateo', email: 'mateo@qatu.bo', role: USER_ROLES.BUYER },
    });

    // Título vacío usa 'Mateo' automáticamente; redes vacías son válidas
    const requestVm = createSellerRequestVm();
    const ok = await requestVm.submit({
        title: '   ',
        phoneNumber: '+591 71111111',
        socialNetworks: [{ name: 'Instagram', url: '' }],
        description: 'I craft and sell handmade Andean textiles.',
    });

    assert.equal(ok, true);
    assert.deepEqual(sentBodies, [{
        path: '/seller-requests',
        body: {
            title: 'Mateo',
            phoneNumber: '+591 71111111',
            description: 'I craft and sell handmade Andean textiles.',
            socialNetworks: [],
        },
    }]);
    assert.equal(requestVm.state.value.status, SELLER_REQUEST_VM_STATUS.SUCCESS);
    assert.equal(requestVm.state.value.submittedRequest.status, SELLER_REQUEST_STATUS.SENT);

    const profileVm = createProfileVm();
    await profileVm.loadSellerStatus();
    assert.equal(profileVm.state.value.user.isActive, true);
    assert.equal(profileVm.state.value.user.activeLabel, 'Active');
    assert.equal(profileVm.state.value.isBuyer, true);
    assert.equal(profileVm.state.value.hasSentRequest, true);
    assert.equal(profileVm.state.value.sellerRequest.status, SELLER_REQUEST_STATUS.SENT);

    requestVm.dispose();
    profileVm.dispose();
});

test('FE-US-08: muestra mensajes específicos ante conflictos 409', async (t) => {
    const originalPost = http.post;
    let nextConflict = { code: 'SELLER_REQUEST_ALREADY_PENDING', message: 'Pending request exists' };

    http.post = async () => {
        const err = new Error('HTTP 409');
        err.status = 409;
        err.code = nextConflict.code;
        err.data = { error: nextConflict };
        throw err;
    };

    const { createSellerRequestVm, SELLER_REQUEST_VM_STATUS } =
        await viteWithClientId.ssrLoadModule('/src/viewmodels/seller-request-vm.js');
    const { resetSellerRequestCache } =
        await viteWithClientId.ssrLoadModule('/src/models/seller-request-model.js');

    t.after(() => {
        http.post = originalPost;
        resetSellerRequestCache();
        clearSession();
    });

    setSession({
        token: 'buyer-jwt',
        user: { id: 12, externalId: 'ext-12', name: 'Valeria', role: USER_ROLES.BUYER },
    });

    const vm = createSellerRequestVm();

    const firstTry = await vm.submit({
        title: 'Cerámica Valeria',
        phoneNumber: '+591 72222222',
        socialNetworks: [{ name: 'Instagram', url: 'https://instagram.com/valeria' }],
        description: 'Handmade ceramic mugs and artisan tableware.',
    });
    assert.equal(firstTry, false);
    assert.equal(vm.state.value.status, SELLER_REQUEST_VM_STATUS.ERROR);
    assert.equal(vm.state.value.isConflict, true);
    assert.match(vm.state.value.submitError, /pending seller request/i);

    nextConflict = { code: 'USER_ALREADY_SELLER', message: 'User is already seller' };
    const secondTry = await vm.submit({
        title: 'Cerámica Valeria',
        phoneNumber: '+591 72222222',
        socialNetworks: [],
        description: 'Handmade ceramic mugs and artisan tableware.',
    });
    assert.equal(secondTry, false);
    assert.equal(vm.state.value.isConflict, true);
    assert.match(vm.state.value.submitError, /already has seller permissions/i);

    vm.dispose();
});

test('un usuario ya autenticado en /login es redirigido fuera de login automáticamente', async (t) => {
    const originalWindow = globalThis.window;
    let currentPath = '/login';
    globalThis.window = {
        location: {
            get pathname() { return currentPath; },
            search: '',
            hash: '',
            origin: 'http://localhost:5173',
        },
        history: {
            pushState: (_s, _t, path) => { currentPath = path; },
            replaceState: (_s, _t, path) => { currentPath = path; },
        },
        addEventListener: () => {},
        dispatchEvent: () => true,
        setInterval: (...args) => globalThis.setInterval(...args),
        clearInterval: (...args) => globalThis.clearInterval(...args),
    };

    t.after(() => {
        globalThis.window = originalWindow;
        clearSession();
    });

    const { Router } = await viteWithClientId.ssrLoadModule('/src/core/router.js');
    const outlet = new MockElement('div');
    let loginRendered = 0;

    setSession({
        token: 'buyer-jwt',
        user: { id: 21, externalId: 'ext-21', name: 'Monica', role: USER_ROLES.BUYER },
    });

    const router = new Router(
        {
            '/': () => new MockElement('catalog-view'),
            '/login': {
                meta: { guestOnly: true },
                handler: () => {
                    loginRendered += 1;
                    return new MockElement('login-view');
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

    const originalAddDocListener = globalThis.document.addEventListener;
    globalThis.document.addEventListener = () => {};
    router.start();
    globalThis.document.addEventListener = originalAddDocListener;

    assert.equal(currentPath, '/');
    assert.equal(loginRendered, 0);
    assert.equal(outlet.children[0]?.tagName, 'CATALOG-VIEW');
});


test('product ratings update the summary after saving and deleting, preserving it on rejection', async () => {
    const { createProductRatingVm } = await viteWithClientId.ssrLoadModule('/src/viewmodels/product-rating-vm.js');
    const calls = [];
    const vm = createProductRatingVm({ id: '42', rating: 4, ratingCount: 2 }, {
        service: {
            get: async () => ({ rating: 3 }),
            save: async (id, rating) => {
                calls.push([id, rating]);
                if (rating === 1) throw { status: 400, data: { message: 'You cannot rate this product.' } };
                return { averageRating: 4.5, ratingCount: 2 };
            },
            remove: async (id) => {
                calls.push([id, null]);
                return { averageRating: 4, ratingCount: 1 };
            },
        },
    });
    await vm.load();
    assert.equal(vm.state.value.rating, 3);
    assert.equal(await vm.submit(5), true);
    assert.equal(vm.state.value.average, 4.5);
    assert.equal(vm.state.value.rating, 5);
    assert.equal(await vm.submit(1), false);
    assert.equal(vm.state.value.average, 4.5);
    assert.equal(vm.state.value.rating, 5);
    assert.equal(vm.state.value.error, 'You cannot rate this product.');
    assert.equal(await vm.submit(null), true);
    assert.equal(vm.state.value.rating, null);
    assert.equal(vm.state.value.count, 1);
    assert.deepEqual(calls, [['42', 5], ['42', 1], ['42', null]]);
});

test('product ratings ignore stale initial reads and prevent duplicate submissions', async () => {
    const { createProductRatingVm } = await viteWithClientId.ssrLoadModule('/src/viewmodels/product-rating-vm.js');
    let finishRead;
    let finishSave;
    let saves = 0;
    const vm = createProductRatingVm({ id: '42', rating: 4, ratingCount: 1 }, {
        service: {
            get: () => new Promise((resolve) => { finishRead = resolve; }),
            save: () => {
                saves += 1;
                return new Promise((resolve) => { finishSave = resolve; });
            },
        },
    });
    const read = vm.load();
    const save = vm.submit(5);
    assert.equal(vm.state.value.busy, true);
    assert.equal(await vm.submit(2), false);
    finishRead({ rating: 1 });
    await read;
    assert.equal(vm.state.value.rating, null);
    finishSave({ averageRating: 4.5, ratingCount: 2 });
    await save;
    assert.equal(vm.state.value.rating, 5);
    assert.equal(saves, 1);
});

test('rating control opens, previews stars, submits and offers removal', async () => {
    const { Observable } = await viteWithClientId.ssrLoadModule('/src/core/observable.js');
    const { createRatingTemplate } = await viteWithClientId.ssrLoadModule('/src/views/product-detail/templates/rating-control.js');
    const submitted = [];
    let loads = 0;
    const state = new Observable({ average: 4, count: 2, rating: 2, busy: false, error: '', message: '' });
    const { element, dispose } = createRatingTemplate({ state, load: () => loads++, submit: (rating) => submitted.push(rating) });
    const [trigger, panel] = element.children;
    const [, stars, remove] = panel.children;
    assert.equal(panel.hidden, true);
    element.dispatchEvent({ type: 'pointerenter' });
    assert.equal(panel.hidden, false);
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
    assert.equal(loads, 1);
    stars.children[3].dispatchEvent({ type: 'pointerenter' });
    assert.deepEqual(stars.children.map((star) => star.textContent), ['★', '★', '★', '★', '☆']);
    stars.dispatchEvent({ type: 'pointerleave' });
    assert.deepEqual(stars.children.map((star) => star.textContent), ['★', '★', '☆', '☆', '☆']);
    stars.children[4].click();
    assert.equal(remove.hidden, false);
    remove.click();
    assert.deepEqual(submitted, [5, null]);
    state.set({ ...state.value, rating: null, average: 3, count: 1 });
    assert.equal(remove.hidden, true);
    assert.match(trigger.textContent, /3.0/);
    dispose();
});

test('rating guests go to sign in on selection and restored sessions can rate without reopening the product', async () => {
    const { Observable } = await viteWithClientId.ssrLoadModule('/src/core/observable.js');
    const { createProductRatingVm } = await viteWithClientId.ssrLoadModule('/src/viewmodels/product-rating-vm.js');
    const { createRatingTemplate } = await viteWithClientId.ssrLoadModule('/src/views/product-detail/templates/rating-control.js');
    const user = new Observable(null);
    let signIns = 0;
    let reads = 0;
    const votes = [];
    const vm = createProductRatingVm({ id: '42', rating: 4, ratingCount: 1 }, {
        userObservable: user,
        onSignIn: () => signIns++,
        service: {
            get: async () => { reads++; return { rating: null }; },
            save: async (id, rating) => {
                votes.push([id, rating]);
                return { averageRating: 4.5, ratingCount: 2 };
            },
        },
    });
    const { element, dispose } = createRatingTemplate(vm);
    const panel = element.children[1];
    const [, stars, , message] = panel.children;
    element.dispatchEvent({ type: 'pointerenter' });
    assert.equal(reads, 0);
    assert.equal(message.textContent, '');
    assert.equal(stars.children[4].disabled, false);
    stars.children[4].click();
    assert.equal(signIns, 1);
    assert.deepEqual(votes, []);
    user.set({ id: 'seller-1', role: 'seller', token: 'test-token' });
    await Promise.resolve();
    assert.equal(reads, 1);
    stars.children[4].click();
    await Promise.resolve();
    assert.deepEqual(votes, [['42', 5]]);
    assert.equal(signIns, 1);
    user.set(null);
    assert.equal(vm.state.value.rating, null);
    stars.children[0].click();
    assert.equal(signIns, 2);
    dispose();
    user.set({ id: 'another-user' });
    assert.equal(reads, 1);
});
