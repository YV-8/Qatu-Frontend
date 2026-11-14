import { Observable } from '../core/observable.js';
import { adminDashboardModel } from '../models/admin-dashboard-model.js';

export const ADMIN_DASHBOARD_STATUS = Object.freeze({
    LOADING: 'loading',
    READY: 'ready',
    ERROR: 'error',
});

// Card order and labels for GET /dashboard/stats (S4).
const METRIC_LABELS = Object.freeze({
    buyers: 'Buyers',
    sellers: 'Sellers',
    products: 'Products',
    clients: 'Clients',
});

function toMetrics(stats) {
    return Object.entries(METRIC_LABELS).map(([key, label]) => ({
        key,
        label,
        value: Number(stats?.[key]) || 0,
    }));
}

/**
 * State and commands for the admin dashboard (FE-US-20, S4).
 * No DOM access: the view only reflects this state.
 */
export function createAdminDashboardVm({ model = adminDashboardModel } = {}) {
    const state = new Observable({
        status: ADMIN_DASHBOARD_STATUS.LOADING,
        metrics: toMetrics(null),
        error: null,
    });

    async function load() {
        state.set({ ...state.value, status: ADMIN_DASHBOARD_STATUS.LOADING, error: null });
        try {
            const stats = await model.stats();
            state.set({
                status: ADMIN_DASHBOARD_STATUS.READY,
                metrics: toMetrics(stats),
                error: null,
            });
        } catch (error) {
            state.set({
                ...state.value,
                status: ADMIN_DASHBOARD_STATUS.ERROR,
                metrics: [],
                error: error?.message || 'The metrics could not be loaded.',
            });
        }
    }

    return { state, load, retry: load };
}
