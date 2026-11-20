import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const store = new Map();
globalThis.localStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
};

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

const { session, setSession, clearSession } = await vite.ssrLoadModule('/src/viewmodels/session-store.js');
const { createCartViewModel } = await vite.ssrLoadModule('/src/viewmodels/cart-vm.js');
const { getActiveSellerKey, productModel } = await vite.ssrLoadModule('/src/models/product-model.js');
const { createAddToCart } = await vite.ssrLoadModule('/src/app/cart-actions.js');
const { USER_ROLES } = await vite.ssrLoadModule('/src/config/roles.js');

test('el carrito está aislado por usuario y un usuario nuevo inicia vacío', () => {
    store.clear();
    clearSession();

    const vm = createCartViewModel({ userObservable: session.user });
    assert.equal(vm.count.value, 0);

    setSession({
        token: 'tok-a',
        user: { id: 'db-a', externalId: 'ext-a', role: USER_ROLES.BUYER },
    });
    assert.equal(vm.count.value, 0);

    vm.addItem({ id: '10', name: 'Aguayo', price: 50, stock: 5 }, 2);
    assert.equal(vm.count.value, 2);

    // Nuevo usuario entra y su carrito debe empezar completamente vacío
    setSession({
        token: 'tok-b',
        user: { id: 'db-b', externalId: 'ext-b', role: USER_ROLES.SELLER },
    });
    assert.equal(vm.count.value, 0);
    assert.deepEqual(vm.state.value.items, []);

    // Agregar algo al usuario B no afecta al usuario A ni al invitado
    vm.addItem({ id: '20', name: 'Cerámica', price: 30, stock: 4 }, 1);
    assert.equal(vm.count.value, 1);

    clearSession();
    assert.equal(vm.count.value, 0);

    setSession({
        token: 'tok-a',
        user: { id: 'db-a', externalId: 'ext-a', role: USER_ROLES.BUYER },
    });
    assert.equal(vm.count.value, 2);
    assert.equal(vm.state.value.items[0].id, '10');

    vm.dispose();
});

test('getActiveSellerKey identifica vendedores autenticados y productModel protege contra auto-compra', async () => {
    clearSession();
    assert.equal(getActiveSellerKey(), '');
    assert.equal(productModel.isOwnProductSync('10'), false);

    setSession({
        token: 'tok-seller',
        user: {
            id: '10000000-0000-0000-0000-000000000001',
            externalId: 'ext-seller',
            role: USER_ROLES.SELLER,
        },
    });
    assert.equal(getActiveSellerKey(), 'ext-seller');

    setSession({
        token: 'tok-buyer',
        user: { id: '2', externalId: 'ext-buyer', role: USER_ROLES.BUYER },
    });
    assert.equal(getActiveSellerKey(), '');
    clearSession();
});

test('addToCart bloquea invitados sin sesión y los redirige a /login', () => {
    store.clear();
    clearSession();
    const vm = createCartViewModel({ userObservable: session.user });
    const destinations = [];
    const addToCart = createAddToCart({
        cartViewModel: vm,
        navigate: (url) => destinations.push(url),
    });

    const addedAsGuest = addToCart({ id: '99', name: 'Poncho', price: 120, stock: 3 }, 1);
    assert.equal(addedAsGuest, false);
    assert.equal(vm.count.value, 0);
    assert.deepEqual(destinations, ['/login']);

    vm.dispose();
});
