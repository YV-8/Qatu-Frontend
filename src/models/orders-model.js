import { http } from '../core/http-client.js';

export const ORDER_STATUS = Object.freeze({
    PAID: 'paid',
    COMPLETED: 'completed',
    PENDING: 'pending',
    CANCELLED: 'cancelled',
});

function normalizeOrderItem(raw) {
    if (!raw || typeof raw !== 'object') {
        return {
            productId: null,
            productName: 'Product',
            quantity: 1,
            unitPrice: 0,
            currency: 'USD',
        };
    }
    const quantity = Number(raw.quantity ?? raw.Quantity ?? 1);
    const unitPrice = Number(raw.unitPrice ?? raw.UnitPrice ?? raw.price ?? 0);
    return {
        productId: raw.productId ?? raw.ProductId ?? raw.id ?? null,
        productName: String(raw.productName ?? raw.ProductName ?? raw.name ?? '').trim() || 'Product',
        quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : 1,
        unitPrice: Number.isFinite(unitPrice) && unitPrice >= 0 ? unitPrice : 0,
        currency: String(raw.currency ?? raw.Currency ?? 'USD').trim() || 'USD',
    };
}

function normalizeOrder(raw) {
    const rawItems = raw?.items ?? raw?.Items;
    const totalAmount = Number(raw?.totalAmount ?? raw?.TotalAmount ?? raw?.total ?? 0);
    return {
        id: raw?.orderId ?? raw?.OrderId ?? raw?.id ?? null,
        status: String(raw?.status ?? raw?.Status ?? '').trim().toLowerCase() || ORDER_STATUS.PAID,
        totalAmount: Number.isFinite(totalAmount) && totalAmount >= 0 ? totalAmount : 0,
        currency: String(raw?.currency ?? raw?.Currency ?? 'USD').trim() || 'USD',
        createdAt: raw?.createdAt ?? raw?.CreatedAt ?? raw?.purchasedAt ?? null,
        items: Array.isArray(rawItems) ? rawItems.map(normalizeOrderItem) : [],
    };
}

export function toOrdersError(error) {
    const body = error?.data ?? null;
    const status = error?.status ?? 0;
    const code = body?.error?.code ?? body?.code ?? error?.code ?? null;
    const backendMessage = String(body?.error?.message ?? body?.message ?? body?.Message ?? '').trim();

    let message = backendMessage;
    if (!message || message === `HTTP ${status}`) {
        message = status === 401
            ? 'Your session has expired. Please sign in again.'
            : status === 403
                ? 'You do not have permission to view purchase history.'
                : status === 0
                    ? 'Unable to reach the server. Please try again.'
                    : 'Unable to load your purchase history right now. Please try again.';
    }

    const normalized = new Error(message);
    normalized.status = status;
    normalized.code = code;
    return normalized;
}

export const ordersModel = {
    /**
     * Fetches the authenticated buyer's orders ordered by creation date (newest first).
     */
    async list() {
        try {
            const response = await http.get('/orders');
            const rawList = Array.isArray(response)
                ? response
                : (Array.isArray(response?.data)
                    ? response.data
                    : (Array.isArray(response?.items) ? response.items : []));

            return rawList
                .map(normalizeOrder)
                .sort((a, b) => {
                    const ta = Date.parse(a.createdAt ?? 0) || 0;
                    const tb = Date.parse(b.createdAt ?? 0) || 0;
                    if (tb !== ta) return tb - ta;
                    return Number(b.id ?? 0) - Number(a.id ?? 0);
                });
        } catch (error) {
            throw toOrdersError(error);
        }
    },
};

