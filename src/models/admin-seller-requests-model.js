import { http } from '../core/http-client.js';
import { toAdminApiError, toListMeta } from './admin-api.js';

export const SELLER_REQUEST_STATUS = Object.freeze({
    PENDING: 'PENDING',
    APPROVED: 'APPROVED',
    DENIED: 'DENIED',
});

const DEFAULT_LIMIT = 10;

/**
 * Seller requests model (S2): GET /seller-requests (admin only)
 * -> { data: [{ id, userId, userName, dateRequest, status }], meta: { page, limit, total } }.
 */
export const adminSellerRequestsModel = {
    /**
     * @param {Object} [options] Filters.
     * @param {string} [options.status] PENDING | APPROVED | DENIED ('' = all).
     * @param {number} [options.page] Page number.
     * @param {number} [options.limit] Page size.
     * @returns {Promise<{items: Object[], meta: Object}>}
     */
    async list({ status = '', page = 1, limit = DEFAULT_LIMIT } = {}) {
        const params = { page, limit };
        if (status) params.status = status;
        try {
            const data = await http.get('/seller-requests', { params });
            return {
                items: Array.isArray(data?.data) ? data.data : [],
                meta: toListMeta(data?.meta, page, limit),
            };
        } catch (error) {
            throw toAdminApiError(error);
        }
    },
};
