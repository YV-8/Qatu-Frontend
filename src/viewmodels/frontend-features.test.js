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
const { setSession, clearSession } =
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

