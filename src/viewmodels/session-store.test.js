import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const vite = await createServer({
    configFile: false,
    envDir: false,
    server: { middlewareMode: true },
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

const { http } = await vite.ssrLoadModule('/src/core/http-client.js');
const { authModel } = await vite.ssrLoadModule('/src/models/auth-model.js');
const { createAuthVm } = await vite.ssrLoadModule('/src/viewmodels/auth-vm.js');
const { session, getUser, getAuthToken, getBuyerAuthToken, setSession, clearSession, clearLegacySession } =
    await vite.ssrLoadModule('/src/viewmodels/session-store.js');

test('el login conserva usuario y token solo en memoria y limpia la sesión anterior', async (t) => {
    const storageDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    const values = new Map([['qatu:session', 'old session']]);
    Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: {
            removeItem: (key) => values.delete(key),
            setItem: (key, value) => values.set(key, value),
        },
    });
    const post = http.post;
    http.post = async () => ({ token: 'test-token', user: { id: 7, role: 'admin' } });
    t.after(() => {
        http.post = post;
        clearSession();
        if (storageDescriptor) Object.defineProperty(globalThis, 'localStorage', storageDescriptor);
        else delete globalThis.localStorage;
    });

    clearLegacySession();
    assert.equal(values.has('qatu:session'), false);

    const vm = createAuthVm();
    assert.equal(await vm.login({ email: 'admin@example.test', password: 'test' }), true);
    assert.deepEqual(getUser(), { id: 7, role: 'admin', token: 'test-token' });
    assert.equal(getAuthToken(), 'test-token');
    assert.equal(values.size, 0);

    clearSession();
    assert.equal(getUser(), null);
    assert.equal(getAuthToken(), null);
});

test('el proveedor de imágenes solo devuelve el token de un comprador', (t) => {
    t.after(clearSession);
    assert.equal(getBuyerAuthToken(), null);

    setSession({ token: 'buyer-token', user: { role: 'buyer' } });
    assert.equal(getBuyerAuthToken(), 'buyer-token');
    setSession({ token: 'seller-token', user: { role: 'seller' } });
    assert.equal(getBuyerAuthToken(), null);
    setSession({ token: 'admin-token', user: { role: 'admin' } });
    assert.equal(getBuyerAuthToken(), null);
    clearSession();
    assert.equal(getBuyerAuthToken(), null);
});

test('una respuesta de hidratación pendiente no restaura la sesión tras cerrar sesión', async (t) => {
    const post = http.post;
    const get = http.get;
    http.post = async () => ({ token: 'test-token', user: { id: 7, role: 'admin' } });
    let resolveRequest;
    http.get = () => new Promise((resolve) => { resolveRequest = resolve; });
    t.after(() => {
        http.post = post;
        http.get = get;
        clearSession();
    });

    await authModel.login({ email: 'admin@example.test', password: 'test' });
    const hydration = authModel.hydrate();
    clearSession();
    resolveRequest({ userId: 7, role: 'admin' });
    assert.equal(await hydration, null);
    assert.equal(session.user.value, null);
    assert.equal(getAuthToken(), null);
});
