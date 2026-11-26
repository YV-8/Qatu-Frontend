import { Observable } from '../core/observable.js';
import { adminSalesModel } from '../models/admin-sales-model.js';

export const ADMIN_SALES_STATUS = Object.freeze({
    LOADING: 'loading',
    READY: 'ready',
    ERROR: 'error',
});

function orderDate(order) {
    return String(order.createdAt ?? '').slice(0, 10);
}

export function filterOrders(orders, filters) {
    return orders.filter((order) => {
        const date = orderDate(order);
        if (filters.startDate && date < filters.startDate) return false;
        if (filters.endDate && date > filters.endDate) return false;
        return filters.status === 'all' || order.status === filters.status;
    });
}

export function summarizeSales(orders) {
    const paidOrders = orders.filter((order) => order.status === 'paid');
    const cancelledOrders = orders.filter((order) => order.status === 'cancelled');
    const totalRevenue = paidOrders.reduce((total, order) => total + order.totalAmount, 0);
    const soldUnits = paidOrders.reduce(
        (total, order) => total + order.items.reduce((sum, item) => sum + item.quantity, 0),
        0,
    );
    const revenueByDay = new Map();
    const products = new Map();

    paidOrders.forEach((order) => {
        const day = orderDate(order);
        revenueByDay.set(day, (revenueByDay.get(day) ?? 0) + order.totalAmount);

        order.items.forEach((item) => {
            const key = String(item.productId ?? item.productName);
            const current = products.get(key) ?? {
                productId: item.productId,
                productName: item.productName,
                quantity: 0,
                revenue: 0,
            };
            current.quantity += item.quantity;
            current.revenue += item.quantity * item.unitPrice;
            products.set(key, current);
        });
    });

    const dailyRevenue = [...revenueByDay.entries()]
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([date, revenue]) => ({ date, revenue }));
    const topProducts = [...products.values()]
        .sort((left, right) => right.quantity - left.quantity || right.revenue - left.revenue);

    return {
        totalRevenue,
        orderCount: orders.length,
        paidCount: paidOrders.length,
        cancelledCount: cancelledOrders.length,
        soldUnits,
        averageOrder: paidOrders.length ? totalRevenue / paidOrders.length : 0,
        paymentRate: orders.length ? (paidOrders.length / orders.length) * 100 : 0,
        dailyRevenue,
        topProducts,
    };
}

export function createAdminSalesVm({ model = adminSalesModel } = {}) {
    const state = new Observable({
        status: ADMIN_SALES_STATUS.LOADING,
        orders: [],
        allOrders: [],
        filters: { startDate: '', endDate: '', status: 'all' },
        summary: summarizeSales([]),
        error: null,
    });
    let loadVersion = 0;

    function updateFiltered(changes = {}) {
        const filters = { ...state.value.filters, ...changes };
        const orders = filterOrders(state.value.allOrders, filters)
            .sort((left, right) => String(right.createdAt).localeCompare(String(left.createdAt)));
        state.set({
            ...state.value,
            filters,
            orders,
            summary: summarizeSales(orders),
        });
    }

    async function load() {
        const version = ++loadVersion;
        state.set({ ...state.value, status: ADMIN_SALES_STATUS.LOADING, error: null });
        try {
            const allOrders = await model.list();
            if (version !== loadVersion) return;
            state.set({ ...state.value, status: ADMIN_SALES_STATUS.READY, allOrders });
            updateFiltered();
        } catch (error) {
            if (version !== loadVersion) return;
            state.set({
                ...state.value,
                status: ADMIN_SALES_STATUS.ERROR,
                error: error?.message || 'Sales analytics could not be loaded.',
            });
        }
    }

    function setFilters(changes) {
        updateFiltered(changes);
    }

    function clearFilters() {
        updateFiltered({ startDate: '', endDate: '', status: 'all' });
    }

    return {
        state,
        load,
        retry: load,
        setFilters,
        clearFilters,
        dispose: () => { loadVersion += 1; },
    };
}
