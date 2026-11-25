import { Observable } from '../../../src/core/observable.js';
import { session } from '../../../src/viewmodels/session-store.js';
import { createSidebarVm } from '../../../src/viewmodels/sidebar-vm.js';

describe('sidebar-vm', () => {
    afterEach(() => {
        session.user.set(null);
    });

    test('el sidebar permite dashboard y carrito a invitados y habilita las demás opciones al entrar', () => {
        session.user.set(null);
        const cart = new Observable(2);
        const vm = createSidebarVm({ badges: { cart } });

        expect(vm.state.value.items.map((item) => item.id)).toEqual(
            ['dashboard', 'notifications', 'cart', 'history'],
        );
        expect(vm.state.value.items.filter((item) => !item.locked).map((item) => item.id)).toEqual(
            ['dashboard', 'cart'],
        );
        expect(vm.state.value.items.filter((item) => item.locked).map((item) => item.id)).toEqual(
            ['notifications', 'history'],
        );

        session.user.set({ role: 'buyer' });
        expect(vm.state.value.items.every((item) => !item.locked)).toBe(true);
        expect(vm.state.value.items.find((item) => item.id === 'cart').badge).toBe(2);

        cart.set(3);
        expect(vm.state.value.items.find((item) => item.id === 'cart').badge).toBe(3);

        session.user.set(null);
        expect(vm.state.value.items.filter((item) => !item.locked).map((item) => item.id)).toEqual(
            ['dashboard', 'cart'],
        );
        vm.dispose();
    });

    test('el sidebar conserva las opciones y enlaces correspondientes a cada rol', () => {
        session.user.set({ role: 'seller' });
        const cart = new Observable(2);
        const vm = createSidebarVm({ badges: { cart } });
        expect(vm.state.value.items.some((item) => item.id === 'seller-products')).toBe(true);
        expect(vm.state.value.items.some((item) => item.id === 'history')).toBe(true);
        vm.setPath('/cart');
        const sellerCart = vm.state.value.items.find((item) => item.id === 'cart');
        expect(sellerCart.href).toBe('/cart');
        expect(sellerCart.locked).toBe(false);
        expect(sellerCart.active).toBe(true);
        expect(sellerCart.badge).toBe(2);

        session.user.set({ role: 'admin' });
        vm.setPath('/admin/seller-requests');
        const sellerRequests = vm.state.value.items.find((item) => item.id === 'seller-requests');
        expect(sellerRequests.href).toBe('/admin/seller-requests');
        expect(sellerRequests.icon).toBe('seller-requests');
        expect(sellerRequests.active).toBe(true);
        expect(sellerRequests.locked).toBe(false);
        expect(vm.state.value.items.some((item) => item.id === 'administration')).toBe(false);
        expect(vm.state.value.items.some((item) => item.id === 'admin-users')).toBe(true);
        expect(vm.state.value.items.some((item) => item.id === 'statistics')).toBe(true);
        expect(vm.state.value.items.some((item) => item.id === 'cart')).toBe(false);

        vm.dispose();
    });
});

