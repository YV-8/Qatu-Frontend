import { http } from '../core/http-client.js';
import { toAdminApiError, toListMeta } from './admin-api.js';

export const SELLER_REQUEST_STATUS = Object.freeze({
    PENDING: 'PENDING',
    APPROVED: 'APPROVED',
    DENIED: 'DENIED',
});

const DEFAULT_LIMIT = 10;
const cachedById = new Map();

function normalizeStatus(status) {
    const raw = String(status ?? '').trim().toUpperCase();
    if (raw === 'APPROVED') return SELLER_REQUEST_STATUS.APPROVED;
    if (raw === 'DENIED' || raw === 'REJECTED') return SELLER_REQUEST_STATUS.DENIED;
    return SELLER_REQUEST_STATUS.PENDING;
}

function cacheItem(item) {
    if (item && item.id != null) {
        cachedById.set(String(item.id), {
            ...item,
            status: normalizeStatus(item.status),
        });
    }
}

/**
 * Seller requests model (S2 + BE-US-12):
 * - GET /seller-requests (admin only)
 * - POST /admin/seller-requests/{id}/approve
 * - POST /admin/seller-requests/{id}/reject
 */
export const adminSellerRequestsModel = {
    async list({ status = '', page = 1, limit = DEFAULT_LIMIT } = {}) {
        const params = { page, limit };
        if (status) params.status = status;
        try {
            const data = await http.get('/seller-requests', { params });
            const items = Array.isArray(data?.data) ? data.data : [];
            items.forEach(cacheItem);
            return {
                items,
                meta: toListMeta(data?.meta, page, limit),
            };
        } catch (error) {
            throw toAdminApiError(error);
        }
    },

    async getById(id) {
        const key = String(id ?? '').trim();
        if (!key) return null;
        if (cachedById.has(key)) {
            return cachedById.get(key);
        }
        try {
            const data = await http.get('/seller-requests', { params: { page: 1, limit: 100 } });
            const items = Array.isArray(data?.data) ? data.data : [];
            items.forEach(cacheItem);
            return cachedById.get(key) ?? null;
        } catch (error) {
            throw toAdminApiError(error);
        }
    },

    async approve(id) {
        try {
            const result = await http.post(`/admin/seller-requests/${encodeURIComponent(String(id))}/approve`, {});
            const existing = cachedById.get(String(id));
            if (existing) {
                cacheItem({ ...existing, status: SELLER_REQUEST_STATUS.APPROVED });
            }
            return result;
        } catch (error) {
            throw toAdminApiError(error);
        }
    },

    async reject(id, reason) {
        try {
            const result = await http.post(`/admin/seller-requests/${encodeURIComponent(String(id))}/reject`, {
                reason: String(reason ?? '').trim(),
            });
            const existing = cachedById.get(String(id));
            if (existing) {
                cacheItem({
                    ...existing,
                    status: SELLER_REQUEST_STATUS.DENIED,
                    reviewNote: String(reason ?? '').trim(),
                });
            }
            return result;
        } catch (error) {
            throw toAdminApiError(error);
        }
    },
};
