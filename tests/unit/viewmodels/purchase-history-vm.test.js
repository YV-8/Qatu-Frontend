import { jest } from '@jest/globals';
import {
    createPurchaseHistoryVm,
    PURCHASE_HISTORY_STATUS,
} from '../../../src/viewmodels/purchase-history-vm.js';

describe('purchase-history-vm (FE-US-29)', () => {
    test('transiciona de loading a ready formateando fecha, estado, ítems y total', async () => {
        let resolveList;
        const model = {
            list: jest.fn(() => new Promise((resolve) => {
                resolveList = resolve;
            })),
        };

        const vm = createPurchaseHistoryVm({ model });
        expect(vm.state.value.status).toBe(PURCHASE_HISTORY_STATUS.LOADING);

        const loadPromise = vm.load();
        expect(vm.state.value.status).toBe(PURCHASE_HISTORY_STATUS.LOADING);

        resolveList([
            {
                id: 42,
                status: 'paid',
                totalAmount: 150,
                currency: 'USD',
                createdAt: '2026-11-24T20:00:00Z',
                items: [
                    {
                        productId: 7,
                        productName: 'Sombrero artesanal',
                        quantity: 2,
                        unitPrice: 75,
                        currency: 'USD',
                    },
                ],
            },
        ]);
        await loadPromise;

        expect(vm.state.value.status).toBe(PURCHASE_HISTORY_STATUS.READY);
        expect(vm.state.value.orders).toHaveLength(1);
        expect(vm.state.value.orders[0]).toMatchObject({
            id: 42,
            orderLabel: 'Order #42',
            dateLabel: 'Nov 24, 2026',
            status: 'paid',
            statusLabel: 'Paid',
            statusTone: 'success',
        });
        expect(vm.state.value.orders[0].items[0]).toMatchObject({
            productId: 7,
            productName: 'Sombrero artesanal',
            quantity: 2,
        });
    });

    test('maneja estado empty, error y retry()', async () => {
        const model = {
            list: jest.fn()
                .mockResolvedValueOnce([])
                .mockRejectedValueOnce(new Error('Network error'))
                .mockResolvedValueOnce([
                    {
                        id: 9,
                        status: 'completed',
                        totalAmount: 25,
                        currency: 'USD',
                        createdAt: '2026-11-01T12:00:00Z',
                        items: [],
                    },
                ]),
        };

        const vm = createPurchaseHistoryVm({ model });

        await vm.load();
        expect(vm.state.value.status).toBe(PURCHASE_HISTORY_STATUS.EMPTY);
        expect(vm.state.value.orders).toEqual([]);

        await vm.load();
        expect(vm.state.value.status).toBe(PURCHASE_HISTORY_STATUS.ERROR);
        expect(vm.state.value.error).toBe('Network error');

        await vm.retry();
        expect(vm.state.value.status).toBe(PURCHASE_HISTORY_STATUS.READY);
        expect(vm.state.value.orders[0].statusLabel).toBe('Completed');
    });

    test('descarta respuestas obsoletas si se lanza un retry antes de terminar el load previo', async () => {
        let resolveSlow;
        let resolveFast;
        const model = {
            list: jest.fn()
                .mockImplementationOnce(() => new Promise((r) => { resolveSlow = r; }))
                .mockImplementationOnce(() => new Promise((r) => { resolveFast = r; })),
        };

        const vm = createPurchaseHistoryVm({ model });
        const slow = vm.load();
        const fast = vm.retry();

        resolveFast([
            {
                id: 2,
                status: 'paid',
                totalAmount: 80,
                currency: 'USD',
                createdAt: '2026-11-25T10:00:00Z',
                items: [],
            },
        ]);
        await fast;

        resolveSlow([
            {
                id: 1,
                status: 'paid',
                totalAmount: 10,
                currency: 'USD',
                createdAt: '2026-10-01T10:00:00Z',
                items: [],
            },
        ]);
        await slow;

        expect(vm.state.value.orders.map((o) => o.id)).toEqual([2]);
    });
});

