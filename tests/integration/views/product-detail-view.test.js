import { Observable } from '../../../src/core/observable.js';
import { http } from '../../../src/core/http-client.js';
import { supabase } from '../../../src/core/supabase-client.js';
import { session } from '../../../src/viewmodels/session-store.js';
import { renderProductDetail } from '../../../src/views/product-detail/product-detail-view.js';
import { createRoutes } from '../../../src/app/routes.js';
import { productModel } from '../../../src/models/product-model.js';

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('product-detail-view', () => {
    const originalGet = http.get;
    const originalPost = http.post;
    const originalGetById = productModel.getById;
    const originalIsOwnProduct = productModel.isOwnProduct;
    const originalListRelated = productModel.listRelated;

    afterEach(() => {
        http.get = originalGet;
        http.post = originalPost;
        productModel.getById = originalGetById;
        productModel.isOwnProduct = originalIsOwnProduct;
        productModel.listRelated = originalListRelated;
        session.user.set(null);
        sessionStorage.clear();
        window.history.replaceState(null, '', '/');
    });

    afterAll(async () => {
        await supabase.auth.stopAutoRefresh?.();
    });

    test('product detail mounts, renders a loaded product despite unavailable comments, and disposes', async () => {
        http.get = async () => {
            throw Object.assign(new Error('HTTP 404'), { status: 404 });
        };

        const root = document.createElement('div');
        const vm = { state: new Observable({ status: 'loading' }), retry() {} };
        let signIns = 0;
        const dispose = renderProductDetail(root, vm, { onSignIn: () => signIns++ });

        const article = root.children[0];
        const content = article.querySelector('[data-content]');
        expect(content.children[0].className).toBe('product-detail__loading');

        vm.state.set({
            status: 'ready',
            product: { id: 1, name: 'Test product', price: 10 },
            images: [],
        });

        const title = content.querySelector('h1');
        expect(title.textContent).toBe('Test product');

        await flushPromises();

        const comments = article.querySelector('.comments');
        expect(comments.querySelector('[data-load-error]').hidden).toBe(false);
        expect(comments.querySelector('[data-load-error] span').textContent).toMatch(/try again later/);
        expect(comments.querySelector('[data-submit]').hidden).not.toBe(true);
        expect(comments.querySelector('[data-cancel]').hidden).not.toBe(true);
        expect(comments.querySelector('[data-submit]').textContent).toBe('Sign in to comment');

        comments.querySelector('form').dispatchEvent(new Event('submit', { cancelable: true }));
        expect(signIns).toBe(1);

        session.user.set({ id: 'buyer', name: 'Buyer', token: 'test-token' });
        expect(comments.querySelector('[data-submit]').textContent).toBe('Comment');
        expect(comments.querySelector('[data-submit]').disabled).toBe(true);

        const input = comments.querySelector('textarea');
        comments.querySelector('[data-stars]').children[4].click();
        input.value = 'Is this available in blue?';
        input.dispatchEvent(new Event('input'));
        expect(comments.querySelector('[data-submit]').disabled).toBe(false);

        http.post = async (path, body) => {
            expect(path).toBe('/products/1/comments');
            expect(body).toEqual({ body: 'Is this available in blue?', rating: 5 });
            return {
                id: 'new',
                ...body,
                author: { id: 'buyer', name: 'Buyer' },
                createdAt: '2026-11-21T00:00:00Z',
            };
        };

        comments.querySelector('form').dispatchEvent(new Event('submit', { cancelable: true }));
        await flushPromises();

        expect(signIns).toBe(1);
        expect(comments.querySelector('[data-list]').children).toHaveLength(1);
        expect(comments.querySelector('[data-submit]').textContent).toBe('Already submitted');

        session.user.set(null);
        expect(comments.querySelector('[data-submit]').textContent).toBe('Sign in to comment');
        expect(comments.querySelector('[data-submit]').disabled).toBe(false);
        expect(() => dispose()).not.toThrow();

        // Exercise the actual route callback as well as the component's submit handler.
        productModel.getById = async () => ({ id: 1, name: 'Test product', price: 10 });
        productModel.isOwnProduct = async () => false;
        productModel.listRelated = async () => [];
        window.history.replaceState(null, '', '/products/1?source=catalog');

        let destination;
        let disposeRoute;
        const routes = createRoutes({
            mounter: {
                mount(render) {
                    const mountRoot = document.createElement('div');
                    disposeRoute = render(mountRoot);
                    return mountRoot;
                },
            },
            navigate: (path) => {
                destination = path;
            },
            cartViewModel: { state: new Observable({ items: [], itemCount: 0, total: 0 }) },
            authVm: {},
        });

        const routeRoot = routes['/products/:id']({ params: { id: '1' } });
        await flushPromises();
        const routeComments = routeRoot.querySelector('.comments');
        routeComments.querySelector('form').dispatchEvent(new Event('submit', { cancelable: true }));
        expect(destination).toBe('/login');
        expect(sessionStorage.getItem('qatu.auth.returnTo')).toBe('/products/1?source=catalog');
        disposeRoute();
    });
});

