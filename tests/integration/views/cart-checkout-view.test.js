import { http } from '../../../src/core/http-client.js';
import { supabase } from '../../../src/core/supabase-client.js';
import { session, setSession, clearSession } from '../../../src/viewmodels/session-store.js';
import { createCartViewModel } from '../../../src/viewmodels/cart-vm.js';
import { createAddToCart } from '../../../src/app/cart-actions.js';
import { createRoutes } from '../../../src/app/routes.js';
import { USER_ROLES } from '../../../src/config/roles.js';

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('cart & checkout integration flow', () => {
    const originalPost = http.post;

    beforeEach(() => {
        localStorage.clear();
        sessionStorage.clear();
        clearSession();
    });

    afterEach(() => {
        http.post = originalPost;
        localStorage.clear();
        sessionStorage.clear();
        clearSession();
    });

    afterAll(async () => {
        await supabase.auth.stopAutoRefresh?.();
    });

    test('permite agregar productos al carrito, renderizarlos en cart-view y pagar vía POST /orders vaciando el carrito', async () => {
        setSession({
            token: 'buyer-jwt',
            user: { id: 1, externalId: 'ext-buyer-1', name: 'Ana', role: USER_ROLES.BUYER },
        });

        const sentOrders = [];
        http.post = async (path, body, config) => {
            sentOrders.push({ path, body, idempotencyKey: config?.headers?.['Idempotency-Key'] });
            return {
                orderId: 501,
                status: 'paid',
                totalAmount: 130,
                currency: 'USD',
                createdAt: '2026-11-29T18:00:00Z',
                items: [
                    {
                        productId: 10,
                        productName: 'Aguayo tradicional',
                        quantity: 2,
                        unitPrice: 50,
                        currency: 'USD',
                    },
                    {
                        productId: 20,
                        productName: 'Taza cerámica',
                        quantity: 1,
                        unitPrice: 30,
                        currency: 'USD',
                    },
                ],
            };
        };

        const cartViewModel = createCartViewModel({ userObservable: session.user });
        const addToCart = createAddToCart({ cartViewModel, navigate: () => {} });
        const routes = createRoutes({
            mounter: { clear() {}, mount: (render) => render(document.createElement('div')) },
            navigate: () => {},
            cartViewModel,
            authVm: { init() {} },
        });

        expect(addToCart({ id: 10, name: 'Aguayo tradicional', price: 50, stock: 5 }, 2)).toBe(true);
        expect(addToCart({ id: 20, name: 'Taza cerámica', price: 30, stock: 3 }, 1)).toBe(true);

        const cartView = routes['/cart']();
        const items = cartView.shadowRoot.querySelectorAll('cart-template');
        expect(items).toHaveLength(2);
        expect(cartView.shadowRoot.querySelector('.count').textContent).toBe('3 items');
        expect(cartView.shadowRoot.querySelector('.summary-total').textContent).toContain('130');
        expect(cartView.shadowRoot.querySelector('.checkout').getAttribute('href')).toBe('/checkout');

        // Ejecutar checkout (/checkout)
        const checkoutView = routes['/checkout'].handler();
        await flushPromises();

        expect(sentOrders).toHaveLength(1);
        expect(sentOrders[0].path).toBe('/orders');
        expect(sentOrders[0].body).toEqual({
            items: [
                { productId: 10, quantity: 2 },
                { productId: 20, quantity: 1 },
            ],
        });
        expect(sentOrders[0].idempotencyKey).toBeTruthy();

        expect(checkoutView.shadowRoot.querySelector('h1').textContent).toBe('Purchase made!');
        expect(checkoutView.shadowRoot.querySelector('.purchase-info').textContent).toContain('Purchase #501');
        expect(checkoutView.shadowRoot.querySelectorAll('.purchase-items li')).toHaveLength(2);

        // El carrito quedó vacío tras confirmar el pago
        expect(cartViewModel.count.value).toBe(0);
        expect(cartView.shadowRoot.querySelector('.empty h2').textContent).toBe('Your cart is empty');

        cartViewModel.dispose();
    });

    test('permite modificar cantidad, sacar un producto del carrito y volverlo a meter', () => {
        setSession({
            token: 'buyer-jwt',
            user: { id: 2, externalId: 'ext-buyer-2', name: 'Luis', role: USER_ROLES.BUYER },
        });

        const cartViewModel = createCartViewModel({ userObservable: session.user });
        const addToCart = createAddToCart({ cartViewModel, navigate: () => {} });
        const routes = createRoutes({
            mounter: { clear() {}, mount: (render) => render(document.createElement('div')) },
            navigate: () => {},
            cartViewModel,
            authVm: { init() {} },
        });

        const product = { id: 30, name: 'Poncho andino', price: 80, stock: 4 };
        expect(addToCart(product, 1)).toBe(true);

        const cartView = routes['/cart']();
        let card = cartView.shadowRoot.querySelector('cart-template');
        expect(card.shadowRoot.querySelector('.name').textContent).toBe('Poncho andino');
        expect(cartView.shadowRoot.querySelector('.count').textContent).toBe('1 item');

        // Aumentar cantidad desde el botón "+" del componente cart-template
        card.shadowRoot.querySelector('button[data-action="increase"]').click();
        expect(cartViewModel.count.value).toBe(2);
        expect(cartView.shadowRoot.querySelector('.count').textContent).toBe('2 items');

        // Sacar del carrito con el botón "Remove"
        card = cartView.shadowRoot.querySelector('cart-template');
        card.shadowRoot.querySelector('button[data-action="remove"]').click();
        expect(cartViewModel.count.value).toBe(0);
        expect(cartView.shadowRoot.querySelectorAll('cart-template')).toHaveLength(0);
        expect(cartView.shadowRoot.querySelector('.empty h2').textContent).toBe('Your cart is empty');

        // Volver a meter el mismo producto al carrito
        expect(addToCart(product, 1)).toBe(true);
        card = cartView.shadowRoot.querySelector('cart-template');
        expect(cartView.shadowRoot.querySelectorAll('cart-template')).toHaveLength(1);
        expect(card.shadowRoot.querySelector('.name').textContent).toBe('Poncho andino');
        expect(card.shadowRoot.querySelector('.quantity-value').textContent).toBe('1');
        expect(cartView.shadowRoot.querySelector('.count').textContent).toBe('1 item');

        cartViewModel.dispose();
    });

    test('si falla POST /orders al pagar muestra el error y conserva los productos en el carrito', async () => {
        setSession({
            token: 'buyer-jwt',
            user: { id: 3, externalId: 'ext-buyer-3', name: 'Sofía', role: USER_ROLES.BUYER },
        });

        http.post = async () => {
            throw new Error('Payment service unavailable');
        };

        const cartViewModel = createCartViewModel({ userObservable: session.user });
        const addToCart = createAddToCart({ cartViewModel, navigate: () => {} });
        const routes = createRoutes({
            mounter: { clear() {}, mount: (render) => render(document.createElement('div')) },
            navigate: () => {},
            cartViewModel,
            authVm: { init() {} },
        });

        addToCart({ id: 40, name: 'Manta tejida', price: 60, stock: 2 }, 1);
        const checkoutView = routes['/checkout'].handler();
        await flushPromises();

        expect(checkoutView.shadowRoot.querySelector('h1').textContent).toBe('Order could not be created');
        expect(checkoutView.shadowRoot.querySelector('.purchase-info').textContent).toBe('Payment service unavailable');
        expect(checkoutView.shadowRoot.querySelector('a[href="/cart"]').textContent).toBe('Return to cart');
        expect(cartViewModel.count.value).toBe(1);

        cartViewModel.dispose();
    });
});

