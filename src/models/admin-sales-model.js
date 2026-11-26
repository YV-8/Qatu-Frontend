import { http } from '../core/http-client.js';
import { toAdminApiError } from './admin-api.js';

export const ADMIN_SALES_URL = '/admin/metrics/orders';

function numberOrZero(value) {
    const number = Number(value);
    return Number.isFinite(number) ? number : 0;
}

function normalizeItem(item) {
    return {
        productId: item?.productId ?? null,
        productName: String(item?.productName ?? 'Unknown product'),
        quantity: numberOrZero(item?.quantity),
        unitPrice: numberOrZero(item?.unitPrice),
        currency: String(item?.currency ?? 'USD'),
    };
}

export function normalizeAdminOrder(order) {
    const items = Array.isArray(order?.items) ? order.items.map(normalizeItem) : [];
    return {
        orderId: order?.orderId ?? null,
        buyerId: String(order?.buyerId ?? ''),
        status: String(order?.status ?? '').trim().toLowerCase(),
        totalAmount: numberOrZero(order?.totalAmount),
        createdAt: String(order?.createdAt ?? ''),
        updatedAt: String(order?.updatedAt ?? ''),
        items,
    };
}

export const adminSalesModel = {
    async list() {
        try {
            const response = await http.get(ADMIN_SALES_URL);
            const orders = Array.isArray(response?.value)
                ? response.value
                : (Array.isArray(response) ? response : []);
            return orders
                .map(normalizeAdminOrder)
                .filter((order) => order.orderId != null);
        } catch (error) {
            throw toAdminApiError(error);
        }
    },
};
