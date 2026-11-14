import { http } from '../core/http-client.js';
import { toAdminApiError, toListMeta } from './admin-api.js';

export const USER_ROLES = Object.freeze(['buyer', 'seller', 'admin']);

const DEFAULT_LIMIT = 10;

/**
 * Users model (S3): GET /users and PATCH /users/{userId} (admin only).
 * List -> { data: [{ id, name, role, createdAt }], meta: { page, limit, total } }.
 */
export const adminUsersModel = {
    /**
     * @param {Object} [options] Filters.
     * @param {string} [options.role] buyer | seller | admin ('' = all).
     * @param {string} [options.q] Name search.
     * @param {number} [options.page] Page number.
     * @param {number} [options.limit] Page size.
     * @returns {Promise<{items: Object[], meta: Object}>}
     */
    async list({ role = '', q = '', page = 1, limit = DEFAULT_LIMIT } = {}) {
        const params = { page, limit };
        if (role) params.role = role;
        if (q) params.q = q;
        try {
            const data = await http.get('/users', { params });
            return {
                items: Array.isArray(data?.data) ? data.data : [],
                meta: toListMeta(data?.meta, page, limit),
            };
        } catch (error) {
            throw toAdminApiError(error);
        }
    },

    /**
     * Changes the role of a user: PATCH /users/{userId} { role }.
     * 400 INVALID_ROLE / 404 USER_NOT_FOUND surface as normalized errors.
     *
     * @param {string|number} userId Target user.
     * @param {string} role buyer | seller | admin.
     * @returns {Promise<Object>} Updated user { id, name, role, createdAt }.
     */
    async updateRole(userId, role) {
        try {
            const data = await http.patch(`/users/${encodeURIComponent(String(userId))}`, { role });
            return data ?? null;
        } catch (error) {
            throw toAdminApiError(error);
        }
    },
};
