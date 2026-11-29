import { http } from '../core/http-client.js';

export const ORDERS_URL = '/orders';

function createIdempotencyKey() {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
    return `order-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function normalizeItem(item) {
    const productId = Number(item?.productId);
    const quantity = Number(item?.quantity);

    if (!Number.isInteger(productId) || productId <= 0) {
        throw new Error('Every order item must have a valid productId.');
    }
    if (!Number.isInteger(quantity) || quantity <= 0) {
        throw new Error('Every order item must have a valid quantity.');
    }

    return { productId, quantity };
}

function normalizeOrder(order) {
    if (!order || order.orderId == null) {
        throw new Error('The server returned an invalid order confirmation.');
    }

    const items = Array.isArray(order.items) ? order.items : [];
    return {
        orderId: order.orderId,
        status: String(order.status ?? '').toLowerCase(),
        totalAmount: Number(order.totalAmount),
        currency: String(order.currency ?? 'USD'),
        items: items.map((item) => ({
            productId: item.productId,
            productName: String(item.productName ?? ''),
            quantity: Number(item.quantity),
            unitPrice: Number(item.unitPrice),
            currency: String(item.currency ?? order.currency ?? 'USD'),
        })),
        createdAt: order.createdAt ?? null,
    };
}

export const orderModel = {
    createIdempotencyKey,

    async create(items, { idempotencyKey = createIdempotencyKey() } = {}) {
        const normalizedItems = Array.isArray(items) ? items.map(normalizeItem) : [];
        if (!normalizedItems.length) {
            throw new Error('The order must contain at least one item.');
        }

        const order = await http.post(ORDERS_URL, { items: normalizedItems }, {
            headers: {
                Accept: 'application/json;odata.metadata=minimal;odata.streaming=true',
                'Content-Type': 'application/json;odata.metadata=minimal;odata.streaming=true',
                'Idempotency-Key': idempotencyKey,
            },
        });
        return normalizeOrder(order);
    },
};
