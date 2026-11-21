import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const vite = await createServer({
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
        }),
    },
});
after(() => vite.close());

const { Observable } = await vite.ssrLoadModule('/src/core/observable.js');
const { session } = await vite.ssrLoadModule('/src/viewmodels/session-store.js');
const { createSidebarVm } = await vite.ssrLoadModule('/src/viewmodels/sidebar-vm.js');

test('el sidebar permite dashboard y carrito a invitados y habilita las demás opciones al entrar', () => {
    session.user.set(null);
    const cart = new Observable(2);
    const vm = createSidebarVm({ badges: { cart } });

    assert.deepEqual(vm.state.value.items.map((item) => item.id),
        ['dashboard', 'notifications', 'chat', 'cart', 'history']);
    assert.deepEqual(vm.state.value.items.filter((item) => !item.locked).map((item) => item.id),
        ['dashboard', 'cart']);
    assert.deepEqual(vm.state.value.items.filter((item) => item.locked).map((item) => item.id),
        ['notifications', 'chat', 'history']);

    session.user.set({ role: 'buyer' });
    assert.ok(vm.state.value.items.every((item) => !item.locked));
    assert.equal(vm.state.value.items.find((item) => item.id === 'cart').badge, 2);
    cart.set(3);
    assert.equal(vm.state.value.items.find((item) => item.id === 'cart').badge, 3);

    session.user.set(null);
    assert.deepEqual(vm.state.value.items.filter((item) => !item.locked).map((item) => item.id),
        ['dashboard', 'cart']);
    vm.dispose();
});

test('el sidebar conserva las opciones y enlaces correspondientes a cada rol', () => {
    session.user.set({ role: 'seller' });
    const cart = new Observable(2);
    const vm = createSidebarVm({ badges: { cart } });
    assert.ok(vm.state.value.items.some((item) => item.id === 'seller-products'));
    vm.setPath('/cart');
    const sellerCart = vm.state.value.items.find((item) => item.id === 'cart');
    assert.equal(sellerCart.href, '/cart');
    assert.equal(sellerCart.locked, false);
    assert.equal(sellerCart.active, true);
    assert.equal(sellerCart.badge, 2);

    session.user.set({ role: 'admin' });
    vm.setPath('/admin/seller-requests');
    const sellerRequests = vm.state.value.items.find((item) => item.id === 'seller-requests');
    assert.equal(sellerRequests.href, '/admin/seller-requests');
    assert.equal(sellerRequests.icon, 'seller-requests');
    assert.equal(sellerRequests.active, true);
    assert.equal(sellerRequests.locked, false);
    assert.ok(!vm.state.value.items.some((item) => item.id === 'administration'));
    assert.ok(vm.state.value.items.some((item) => item.id === 'admin-users'));
    assert.ok(vm.state.value.items.some((item) => item.id === 'statistics'));
    assert.ok(!vm.state.value.items.some((item) => item.id === 'cart'));

    vm.dispose();
    session.user.set(null);
});

test('el tema sigue la sesión y vuelve al comprador al cerrar sesión', async () => {
    const saved = new Map();
    const setGlobal = (name, value) => {
        saved.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
        Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    };
    const elements = new Map();
    const createElement = (tag) => {
        const element = {
            listeners: {},
            append() {},
            replaceChildren() {},
            addEventListener(type, listener) { this.listeners[type] = listener; },
        };
        elements.set(tag, element);
        return element;
    };
    const document = { documentElement: { dataset: {} }, createElement };
    setGlobal('document', document);
    setGlobal('HTMLElement', class {});
    setGlobal('CSSStyleSheet', class { replaceSync() {} });
    setGlobal('customElements', { get() {}, define() {} });

    try {
        const { supabase } = await vite.ssrLoadModule('/src/core/supabase-client.js');
        const originalSignOut = supabase.auth.signOut;
        supabase.auth.signOut = async () => ({ error: null });
        const { createShell } = await vite.ssrLoadModule('/src/app/shell.js');
        setGlobal('window', { location: { pathname: '/' }, addEventListener() {} });
        const destinations = [];
        createShell(createElement('app'), { navigate: (url, options) => destinations.push({ url, options }) });
        assert.equal(document.documentElement.dataset.role, 'buyer');

        session.user.set({ role: 'seller' });
        assert.equal(document.documentElement.dataset.role, 'seller');
        session.user.set({ role: 'admin' });
        assert.equal(document.documentElement.dataset.role, 'admin');

        elements.get('qatu-navbar').listeners.profile();
        await elements.get('qatu-navbar').listeners.logout();
        supabase.auth.signOut = originalSignOut;
        await supabase.auth.stopAutoRefresh?.();
        assert.equal(document.documentElement.dataset.role, 'buyer');
        assert.equal(session.user.value, null);
        assert.deepEqual(destinations, [
            { url: '/profile', options: undefined },
            { url: '/', options: { replace: true } },
        ]);
    } finally {
        for (const [name, descriptor] of saved) {
            if (descriptor) Object.defineProperty(globalThis, name, descriptor);
            else delete globalThis[name];
        }
    }
});
