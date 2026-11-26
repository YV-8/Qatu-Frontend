import { jest } from '@jest/globals';
import { Observable } from '../../../src/core/observable.js';
import { PURCHASE_HISTORY_STATUS } from '../../../src/viewmodels/purchase-history-vm.js';
import { renderPurchaseHistory } from '../../../src/views/purchase-history/purchase-history-view.js';

function createMockVm(overrides = {}) {
    const state = new Observable({
        status: PURCHASE_HISTORY_STATUS.LOADING,
        orders: [],
        error: null,
        ...overrides,
    });
    return {
        state,
        retry: jest.fn(),
    };
}

describe('purchase-history-view (FE-US-29)', () => {
    test('renderiza skeletons en loading y luego muestra órdenes con fecha, productos comprados, estado y total', () => {
        const root = document.createElement('div');
        const vm = createMockVm();
        const dispose = renderPurchaseHistory(root, vm);

        expect(root.querySelectorAll('.purchase-history__skeleton-card')).toHaveLength(3);
        expect(root.textContent).toContain('Loading purchase history');

        vm.state.set({
            status: PURCHASE_HISTORY_STATUS.READY,
            orders: [
                {
                    id: 12,
                    orderLabel: 'Order #12',
                    dateLabel: 'Nov 24, 2026',
                    status: 'paid',
                    statusLabel: 'Paid',
                    statusTone: 'success',
                    totalLabel: '$ 120.50',
                    items: [
                        {
                            productId: 5,
                            productName: 'Aguayo tradicional',
                            quantity: 2,
                            unitPriceLabel: '$ 60.25',
                            lineTotalLabel: '$ 120.50',
                        },
                    ],
                },
            ],
            error: null,
        });

        expect(root.querySelector('.purchase-history__count').textContent).toBe('1 purchase');
        const card = root.querySelector('.purchase-card');
        expect(card).not.toBeNull();
        expect(card.querySelector('.purchase-card__title').textContent).toBe('Order #12');
        expect(card.querySelector('.purchase-card__date').textContent).toBe('Nov 24, 2026');
        expect(card.querySelector('.badge--success').textContent).toBe('Paid');
        const itemLink = card.querySelector('.purchase-card__item-link');
        expect(itemLink.textContent).toBe('Aguayo tradicional');
        expect(itemLink.getAttribute('href')).toBe('/products/5');
        expect(card.textContent).toContain('× 2');
        expect(card.querySelector('.purchase-card__total-value').textContent).toBe('$ 120.50');

        dispose();
    });

    test('renderiza estado empty con enlace al catálogo y estado error con botón Retry', () => {
        const root = document.createElement('div');
        const vm = createMockVm({ status: PURCHASE_HISTORY_STATUS.EMPTY });
        const dispose = renderPurchaseHistory(root, vm);

        expect(root.querySelector('.purchase-history__count').textContent).toBe('0 purchases');
        expect(root.textContent).toContain('No purchases yet');
        expect(root.querySelector('.purchase-history__cta').getAttribute('href')).toBe('/');

        vm.state.set({
            status: PURCHASE_HISTORY_STATUS.ERROR,
            orders: [],
            error: 'Could not load purchases.',
        });
        const errorBanner = root.querySelector('[role="alert"]');
        expect(errorBanner.textContent).toContain('Could not load purchases.');
        root.querySelector('.purchase-history__retry').click();
        expect(vm.retry).toHaveBeenCalledTimes(1);

        dispose();
    });
});

