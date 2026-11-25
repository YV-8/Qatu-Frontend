import { http } from '../../../src/core/http-client.js';
import { ordersModel, ORDER_STATUS, toOrdersError } from '../../../src/models/orders-model.js';

describe('orders-model (FE-US-29)', () => {
    const originalGet = http.get;

    afterEach(() => {
        http.get = originalGet;
    });

    test('list consulta GET /orders, normaliza DTOs y ordena por fecha de creación descendente', async () => {
        let requestedPath = null;
        http.get = async (path) => {
            requestedPath = path;
            return [
                {
                    orderId: 10,
                    status: 'Paid',
                    totalAmount: 45,
                    currency: 'USD',
                    createdAt: '2026-11-10T10:00:00Z',
                    items: [
                        { productId: 3, productName: 'Chompa de alpaca', quantity: 1, unitPrice: 45, currency: 'USD' },
                    ],
                },
                {
                    orderId: 15,
                    status: 'completed',
                    totalAmount: 120.5,
                    currency: 'USD',
                    createdAt: '2026-11-24T18:30:00Z',
                    items: [
                        { productId: 8, productName: 'Aguayo', quantity: 2, unitPrice: 60.25, currency: 'USD' },
                    ],
                },
            ];
        };

        const orders = await ordersModel.list();
        expect(requestedPath).toBe('/orders');
        expect(orders.map((o) => o.id)).toEqual([15, 10]);
        expect(orders[0]).toEqual({
            id: 15,
            status: ORDER_STATUS.COMPLETED,
            totalAmount: 120.5,
            currency: 'USD',
            createdAt: '2026-11-24T18:30:00Z',
            items: [
                {
                    productId: 8,
                    productName: 'Aguayo',
                    quantity: 2,
                    unitPrice: 60.25,
                    currency: 'USD',
                },
            ],
        });
        expect(orders[1].status).toBe(ORDER_STATUS.PAID);
    });

    test('list soporta envoltorio { data } o respuesta vacía', async () => {
        http.get = async () => ({ data: [] });
        expect(await ordersModel.list()).toEqual([]);

        http.get = async () => ({
            data: [{ id: 22, status: 'PAID', total: 30, purchasedAt: '2026-11-20T09:00:00Z', items: [] }],
        });
        const list = await ordersModel.list();
        expect(list[0]).toMatchObject({
            id: 22,
            status: ORDER_STATUS.PAID,
            totalAmount: 30,
            createdAt: '2026-11-20T09:00:00Z',
        });
    });

    test('normaliza errores HTTP 401, 403 y fallos de red', async () => {
        http.get = async () => {
            const err = new Error('HTTP 401');
            err.status = 401;
            throw err;
        };
        await expect(ordersModel.list()).rejects.toMatchObject({
            status: 401,
            message: 'Your session has expired. Please sign in again.',
        });

        expect(toOrdersError({ status: 403 }).message).toMatch(/permission to view purchase history/i);
        expect(toOrdersError({ status: 0 }).message).toMatch(/Unable to reach the server/i);
    });
});

