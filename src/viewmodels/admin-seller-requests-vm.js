import { Observable } from '../core/observable.js';
import {
    adminSellerRequestsModel,
    SELLER_REQUEST_STATUS,
} from '../models/admin-seller-requests-model.js';

export const ADMIN_REQUESTS_STATUS = Object.freeze({
    LOADING: 'loading',
    READY: 'ready',
    EMPTY: 'empty',
    ERROR: 'error',
});

const PAGE_SIZE = 10;

// Status badges: PENDING is neutral, APPROVED success, DENIED danger.
export const REQUEST_STATUS_PRESENTATION = Object.freeze({
    [SELLER_REQUEST_STATUS.PENDING]: { label: 'PENDING', tone: 'muted' },
    [SELLER_REQUEST_STATUS.APPROVED]: { label: 'APPROVED', tone: 'success' },
    [SELLER_REQUEST_STATUS.DENIED]: { label: 'DENIED', tone: 'danger' },
    REJECTED: { label: 'DENIED', tone: 'danger' },
});

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Formats `dateRequest` without timezone shifts: when the value starts with
 * an ISO date (YYYY-MM-DD) the date part is rendered as-is; otherwise it
 * falls back to Date parsing and finally to the raw text.
 */
function formatDate(value) {
    const text = String(value ?? '').trim();
    if (!text) return 'Not available';
    const isoDate = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoDate) {
        const [, year, month, day] = isoDate;
        const monthLabel = MONTHS[Number(month) - 1] ?? month;
        return `${monthLabel} ${Number(day)}, ${year}`;
    }
    const parsed = new Date(text);
    if (!Number.isNaN(parsed.getTime())) {
        return new Intl.DateTimeFormat('en-US', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        }).format(parsed);
    }
    return text;
}

function toViewItem(row) {
    const presentation = REQUEST_STATUS_PRESENTATION[row?.status] ?? {
        label: String(row?.status ?? '').toUpperCase() || 'UNKNOWN',
        tone: 'muted',
    };
    return {
        id: row?.id,
        name: String(row?.userName ?? '').trim() || 'Unknown user',
        dateLabel: formatDate(row?.dateRequest),
        status: row?.status,
        statusLabel: presentation.label,
        statusTone: presentation.tone,
    };
}

/**
 * State and commands for the admin seller-requests list (FE-US-20, S2).
 * Loads through GET /seller-requests; a stale response is discarded so
 * rapid filter/page changes cannot land out of order.
 */
export function createAdminSellerRequestsVm({ model = adminSellerRequestsModel } = {}) {
    let requestToken = 0;

    const state = new Observable({
        status: ADMIN_REQUESTS_STATUS.LOADING,
        requests: [],
        page: 1,
        totalPages: 1,
        total: 0,
        selectedStatus: '',
        error: null,
    });

    async function load({ page = state.value.page, status = state.value.selectedStatus } = {}) {
        const token = ++requestToken;
        state.set({
            ...state.value,
            status: ADMIN_REQUESTS_STATUS.LOADING,
            page,
            selectedStatus: status,
            error: null,
        });
        try {
            const { items, meta } = await model.list({ page, status, limit: PAGE_SIZE });
            if (token !== requestToken) return;
            state.set({
                status: items.length ? ADMIN_REQUESTS_STATUS.READY : ADMIN_REQUESTS_STATUS.EMPTY,
                requests: items.map(toViewItem),
                page: meta.page,
                totalPages: meta.totalPages,
                total: meta.total,
                selectedStatus: status,
                error: null,
            });
        } catch (error) {
            if (token !== requestToken) return;
            state.set({
                ...state.value,
                status: ADMIN_REQUESTS_STATUS.ERROR,
                requests: [],
                error: error?.message || 'The seller requests could not be loaded.',
            });
        }
    }

    function setStatusFilter(status) {
        return load({ page: 1, status: String(status ?? '') });
    }

    function setPage(page) {
        return load({ page });
    }

    return {
        state,
        load,
        retry: load,
        setStatusFilter,
        setPage,
    };
}
