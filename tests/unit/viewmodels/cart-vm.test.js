import { session, setSession, clearSession } from '../../../src/viewmodels/session-store.js';
import { createCartViewModel } from '../../../src/viewmodels/cart-vm.js';
import { createAddToCart } from '../../../src/app/cart-actions.js';
import { USER_ROLES } from '../../../src/config/roles.js';

describe('cart-vm', () => {
    beforeEach(() => {
        localStorage.clear();
        clearSession();
    });

    afterEach(() => {
        localStorage.clear();
        clearSession();
    });

    test('el carrito está aislado por usuario y un usuario nuevo inicia vacío', () => {
        const vm = createCartViewModel({ userObservable: session.user });
        expect(vm.count.value).toBe(0);

        setSession({
            token: 'tok-a',
            user: { id: 'db-a', externalId: 'ext-a', role: USER_ROLES.BUYER },
        });
        expect(vm.count.value).toBe(0);

        vm.addItem({ id: '10', name: 'Aguayo', price: 50, stock: 5 }, 2);
        expect(vm.count.value).toBe(2);

        setSession({
            token: 'tok-b',
            user: { id: 'db-b', externalId: 'ext-b', role: USER_ROLES.SELLER },
        });
        expect(vm.count.value).toBe(0);
        expect(vm.state.value.items).toEqual([]);

        vm.addItem({ id: '20', name: 'Cerámica', price: 30, stock: 4 }, 1);
        expect(vm.count.value).toBe(1);

        clearSession();
        expect(vm.count.value).toBe(0);

        setSession({
            token: 'tok-a',
            user: { id: 'db-a', externalId: 'ext-a', role: USER_ROLES.BUYER },
        });
        expect(vm.count.value).toBe(2);
        expect(vm.state.value.items[0].id).toBe('10');

        vm.dispose();
    });

    test('addToCart bloquea invitados sin sesión y los redirige a /login', () => {
        const vm = createCartViewModel({ userObservable: session.user });
        const destinations = [];
        const addToCart = createAddToCart({
            cartViewModel: vm,
            navigate: (url) => destinations.push(url),
        });

        const addedAsGuest = addToCart({ id: '99', name: 'Poncho', price: 120, stock: 3 }, 1);
        expect(addedAsGuest).toBe(false);
        expect(vm.count.value).toBe(0);
        expect(destinations).toEqual(['/login']);

        vm.dispose();
    });
});

