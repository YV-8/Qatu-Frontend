import { Observable } from '../core/observable.js';
import { ordersModel, ORDER_STATUS } from '../models/orders-model.js';
import { formatPrice } from '../utils/format-price.js';
import { BADGE_TONES } from '../views/product-detail/templates/badge.js';

export const PURCHASE_HISTORY_STATUS = Object.freeze({
    LOADING: 'loading',
    READY: 'ready',
    EMPTY: 'empty',
    ERROR: 'error',
});

export const ORDER_STATUS_PRESENTATION = Object.freeze({
    [ORDER_STATUS.PAID]: { label: 'Paid', tone: BADGE_TONES.SUCCESS },
    [ORDER_STATUS.COMPLETED]: { label: 'Completed', tone: BADGE_TONES.SUCCESS },
    [ORDER_STATUS.PENDING]: { label: 'Pending', tone: BADGE_TONES.MUTED },
    [ORDER_STATUS.CANCELLED]: { label: 'Cancelled', tone: BADGE_TONES.DANGER },
});

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatOrderDate(value) {
    const text = String(value ?? '').trim();
    if (!text) return 'Date unavailable';

    const isoMatch = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
        const [, year, month, day] = isoMatch;
        const monthLabel = MONTHS[Number(month) - 1] ?? month;
        return `${monthLabel} ${Number(day)}, ${year}`;
    }

    const parsed = new Date(text);
    if (!Number.isNaN(parsed.getTime())) {
        return new Intl.DateTimeFormat('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            timeZone: 'UTC',
        }).format(parsed);
    }
    return text;
}

function toViewOrder(order) {
    const presentation = ORDER_STATUS_PRESENTATION[order.status] ?? {
        label: order.status ? order.status.toUpperCase() : 'UNKNOWN',
        tone: BADGE_TONES.MUTED,
    };

    const items = (order.items ?? []).map((item) => ({
        productId: item.productId,
        productName: item.productName,
        quantity: item.quantity,
        unitPriceLabel: formatPrice(item.unitPrice, item.currency),
        lineTotalLabel: formatPrice(item.unitPrice * item.quantity, item.currency),
    }));

    return {
        id: order.id,
        orderLabel: order.id != null ? `Order #${order.id}` : 'Order',
        dateLabel: formatOrderDate(order.createdAt),
        status: order.status,
        statusLabel: presentation.label,
        statusTone: presentation.tone,
        totalLabel: formatPrice(order.totalAmount, order.currency),
        items,
    };
}

/**
 * ViewModel for FE-US-29: View purchase history UI.
 */
export function createPurchaseHistoryVm({ model = ordersModel } = {}) {
    let requestToken = 0;

    const state = new Observable({
        status: PURCHASE_HISTORY_STATUS.LOADING,
        orders: [],
        error: null,
    });

    async function load() {
        const token = ++requestToken;
        state.set({
            status: PURCHASE_HISTORY_STATUS.LOADING,
            orders: [],
            error: null,
        });

        try {
            const orders = await model.list();
            if (token !== requestToken) return;
            const viewOrders = orders.map(toViewOrder);
            state.set({
                status: viewOrders.length
                    ? PURCHASE_HISTORY_STATUS.READY
                    : PURCHASE_HISTORY_STATUS.EMPTY,
                orders: viewOrders,
                error: null,
            });
        } catch (error) {
            if (token !== requestToken) return;
            state.set({
                status: PURCHASE_HISTORY_STATUS.ERROR,
                orders: [],
                error: error?.message || 'Unable to load your purchase history.',
            });
        }
    }

    return {
        state,
        load,
        retry: load,
    };
}

