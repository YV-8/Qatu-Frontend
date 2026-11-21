import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

// Minimal DOM surface for exercising the view's mount, updates and teardown.
class Element {
  constructor(tag) {
    this.tagName = tag;
    this.children = [];
    this.queries = new Map();
    this.listeners = new Map();
    this.classList = { add() {} };
    this.style = {};
  }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  setAttribute() {}
  addEventListener(name, callback) { this.listeners.set(name, callback); }
  querySelector(selector) {
    if (!this.queries.has(selector)) this.queries.set(selector, new Element(selector));
    return this.queries.get(selector);
  }
  remove() {}
}

test('product detail mounts, renders a loaded product despite unavailable comments, and disposes', async () => {
  globalThis.document = { createElement: tag => new Element(tag) };
  globalThis.HTMLElement = Element;
  globalThis.CSSStyleSheet = class { replaceSync() {} };
  const registered = new Map();
  globalThis.customElements = { get: name => registered.get(name), define: (name, type) => registered.set(name, type) };
  const server = await createServer({
    configFile: false, envDir: false, optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    define: { 'import.meta.env': JSON.stringify({
      VITE_APP_ENV: 'test', VITE_API_BASE_URL: 'http://localhost',
      VITE_SUPABASE_URL: 'http://localhost', VITE_SUPABASE_ANON_KEY: 'test', VITE_SUPABASE_STORAGE_BUCKET: 'test',
    }) },
  });
  try {
    const { renderProductDetail } = await server.ssrLoadModule('/src/views/product-detail/product-detail-view.js');
    const { Observable } = await server.ssrLoadModule('/src/core/observable.js');
    const { http } = await server.ssrLoadModule('/src/core/http-client.js');
    const { session } = await server.ssrLoadModule('/src/viewmodels/session-store.js');
    http.get = async () => { throw Object.assign(new Error('HTTP 404'), { status: 404 }); };
    const root = new Element('root');
    const vm = { state: new Observable({ status: 'loading' }), retry() {} };
    let signIns = 0;
    const dispose = renderProductDetail(root, vm, { onSignIn: () => signIns++ });
    const article = root.children[0];
    const content = article.querySelector('[data-content]');
    assert.equal(content.children[0].className, 'product-detail__loading');
    vm.state.set({ status: 'ready', product: { id: 1, name: 'Test product', price: 10 }, images: [] });
    const layout = content.children[0].children[1];
    assert.equal(layout.children[1].children.find(node => node.tagName === 'h1').textContent, 'Test product');
    await new Promise(resolve => setImmediate(resolve));
    const comments = article.children.at(-1).children[0];
    assert.equal(comments.querySelector('[data-load-error]').hidden, false);
    assert.match(comments.querySelector('[data-load-error] span').textContent, /try again later/);
    assert.notEqual(comments.querySelector('[data-submit]').hidden, true);
    assert.notEqual(comments.querySelector('[data-cancel]').hidden, true);
    assert.equal(comments.querySelector('[data-submit]').textContent, 'Sign in to comment');
    comments.querySelector('form').listeners.get('submit')({ preventDefault() {} });
    assert.equal(signIns, 1);
    session.user.set({ id: 'buyer', name: 'Buyer', token: 'test-token' });
    assert.equal(comments.querySelector('[data-submit]').textContent, 'Comment');
    assert.equal(comments.querySelector('[data-submit]').disabled, true);
    const input = comments.querySelector('textarea');
    comments.querySelector('[data-stars]').children[4].listeners.get('click')();
    input.value = 'Is this available in blue?';
    input.listeners.get('input')();
    assert.equal(comments.querySelector('[data-submit]').disabled, false);
    http.post = async (path, body) => {
      assert.equal(path, '/products/1/comments');
      assert.deepEqual(body, { body: 'Is this available in blue?', rating: 5 });
      return { id: 'new', ...body, author: { id: 'buyer', name: 'Buyer' }, createdAt: '2026-11-21T00:00:00Z' };
    };
    comments.querySelector('form').listeners.get('submit')({ preventDefault() {} });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(signIns, 1);
    assert.equal(comments.querySelector('[data-list]').children.length, 1);
    assert.equal(comments.querySelector('[data-submit]').textContent, 'Already submitted');
    session.user.set(null);
    assert.equal(comments.querySelector('[data-submit]').textContent, 'Sign in to comment');
    assert.equal(comments.querySelector('[data-submit]').disabled, false);
    assert.equal(content.children[0].children[1], layout);
    assert.doesNotThrow(dispose);

    // Exercise the actual route callback as well as the component's submit handler.
    const { createRoutes } = await server.ssrLoadModule('/src/app/routes.js');
    const { productModel } = await server.ssrLoadModule('/src/models/product-model.js');
    productModel.getById = async () => ({ id: 1, name: 'Test product', price: 10 });
    productModel.isOwnProduct = async () => false;
    productModel.listRelated = async () => [];
    globalThis.window = { location: { pathname: '/products/1', search: '?source=catalog' } };
    const storage = new Map();
    globalThis.sessionStorage = { setItem: (key, value) => storage.set(key, value) };
    let destination;
    let disposeRoute;
    const routes = createRoutes({
      mounter: { mount(render) { const root = new Element('root'); disposeRoute = render(root); return root; } },
      navigate: path => { destination = path; },
      cartViewModel: { state: new Observable({ items: [], itemCount: 0, total: 0 }) },
      authVm: {},
    });
    const routeRoot = routes['/products/:id']({ params: { id: '1' } });
    await new Promise(resolve => setImmediate(resolve));
    const routeComments = routeRoot.children[0].children.at(-1).children[0];
    routeComments.querySelector('form').listeners.get('submit')({ preventDefault() {} });
    assert.equal(destination, '/login');
    assert.equal(storage.get('qatu.auth.returnTo'), '/products/1?source=catalog');
    disposeRoute();
    const { productCommentsService } = await server.ssrLoadModule('/src/models/product-comments-service.js');
    http.get = async () => [{ id: 42, productId: 1, body: 'A real DTO', rating: 3, author: { id: 'buyer', name: 'Buyer' }, createdAt: '2026-11-21T00:00:00Z' }];
    const loaded = await productCommentsService.list(1);
    assert.equal(loaded[0].content, 'A real DTO');
    assert.equal(loaded[0].authorId, 'buyer');
    assert.equal(loaded[0].authorName, 'Buyer');
    assert.equal(loaded[0].rating, 3);
    delete globalThis.window;
    delete globalThis.sessionStorage;
  } finally {
    await server.close();
  }
});
