import { http } from '../core/http-client.js';
import { toAdminApiError } from './admin-api.js';

/**
 * Admin metrics model (S4): GET /dashboard/stats -> { buyers, sellers, products, clients }.
 */
export const adminDashboardModel = {
    async stats() {
        try {
            const data = await http.get('/dashboard/stats');
            const toCount = (value) => {
                const count = Number(value);
                return Number.isInteger(count) ? count : 0;
            };
            return {
                buyers: toCount(data?.buyers),
                sellers: toCount(data?.sellers),
                products: toCount(data?.products),
                clients: toCount(data?.clients),
            };
        } catch (error) {
            throw toAdminApiError(error);
        }
    },
};
