import { http } from '../core/http-client.js';
import { toAdminApiError, toListMeta } from './admin-api.js';

export const SELLER_REQUEST_STATUS = Object.freeze({
    PENDING: 'PENDING',
    APPROVED: 'APPROVED',
    DENIED: 'DENIED',
});

const DEFAULT_LIMIT = 10;

/**
 * Seller requests model (S2 + BE-US-12):
 * - GET /admin/seller-requests (admin only)
 * - GET /admin/seller-requests/{id}
 * - POST /admin/seller-requests/{id}/approve
 * - POST /admin/seller-requests/{id}/reject
 */
export const adminSellerRequestsModel = {
    async list({ status = '', page = 1, limit = DEFAULT_LIMIT } = {}) {
        const params = { page, limit };
        if (status) params.status = status;
        try {
            const data = await http.get('/admin/seller-requests', { params });
            const items = Array.isArray(data?.data) ? data.data : [];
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
        try {
            return await http.get(`/admin/seller-requests/${encodeURIComponent(key)}`);
        } catch (error) {
            if (error?.status === 404) return null;
            throw toAdminApiError(error);
        }
    },

    async approve(id) {
        try {
            const result = await http.post(`/admin/seller-requests/${encodeURIComponent(String(id))}/approve`, {});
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
            return result;
        } catch (error) {
            throw toAdminApiError(error);
        }
    },
};
