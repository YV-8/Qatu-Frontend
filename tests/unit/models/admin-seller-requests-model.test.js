import { http } from '../../../src/core/http-client.js';
import {
    adminSellerRequestsModel,
    SELLER_REQUEST_STATUS,
} from '../../../src/models/admin-seller-requests-model.js';

describe('admin-seller-requests-model (FE-US-11)', () => {
    const originalGet = http.get;
    const originalPost = http.post;

    afterEach(() => {
        http.get = originalGet;
        http.post = originalPost;
    });

    test('list consulta /seller-requests con filtros/paginación y normaliza meta', async () => {
        const seen = [];
        http.get = async (path, config) => {
            seen.push({ path, params: config.params });
            return {
                data: [
                    { id: 101, userName: 'Ana', status: 'PENDING', dateRequest: '2026-11-20' },
                ],
                meta: { page: 2, limit: 10, total: 25 },
            };
        };

        const res = await adminSellerRequestsModel.list({ status: 'PENDING', page: 2, limit: 10 });
        expect(seen).toEqual([{ path: '/seller-requests', params: { page: 2, limit: 10, status: 'PENDING' } }]);
        expect(res.items).toHaveLength(1);
        expect(res.meta).toEqual({ page: 2, limit: 10, total: 25, totalPages: 3 });

        await adminSellerRequestsModel.list({ status: '', page: 1, limit: 10 });
        expect(seen[1].params).toEqual({ page: 1, limit: 10 });
    });

    test('getById usa cache tras list y busca en /seller-requests si no está en cache', async () => {
        let getCalls = 0;
        http.get = async (_path, config) => {
            getCalls += 1;
            expect(config.params).toEqual({ page: 1, limit: 100 });
            return {
                data: [
                    { id: 202, userName: 'Luis', status: 'REJECTED', dateRequest: '2026-11-21' },
                ],
            };
        };

        expect(await adminSellerRequestsModel.getById('')).toBeNull();
        expect(getCalls).toBe(0);

        const found = await adminSellerRequestsModel.getById(202);
        expect(found).toMatchObject({ id: 202, userName: 'Luis', status: SELLER_REQUEST_STATUS.DENIED });
        expect(getCalls).toBe(1);

        // Second read hits cache
        const cached = await adminSellerRequestsModel.getById('202');
        expect(cached.id).toBe(202);
        expect(getCalls).toBe(1);

        expect(await adminSellerRequestsModel.getById(99999)).toBeNull();
        expect(getCalls).toBe(2);
    });

    test('approve y reject envían POST al endpoint admin y actualizan el cache local', async () => {
        http.get = async () => ({
            data: [
                { id: 301, userName: 'Sofía', status: 'PENDING' },
                { id: 302, userName: 'Diego', status: 'PENDING' },
            ],
            meta: { page: 1, limit: 10, total: 2 },
        });
        await adminSellerRequestsModel.list();

        const posts = [];
        http.post = async (path, body) => {
            posts.push({ path, body });
            return { ok: true };
        };

        await adminSellerRequestsModel.approve(301);
        await adminSellerRequestsModel.reject(302, '  Missing clear store description.  ');

        expect(posts).toEqual([
            { path: '/admin/seller-requests/301/approve', body: {} },
            {
                path: '/admin/seller-requests/302/reject',
                body: { reason: 'Missing clear store description.' },
            },
        ]);

        const approvedCached = await adminSellerRequestsModel.getById(301);
        expect(approvedCached.status).toBe(SELLER_REQUEST_STATUS.APPROVED);

        const rejectedCached = await adminSellerRequestsModel.getById(302);
        expect(rejectedCached.status).toBe(SELLER_REQUEST_STATUS.DENIED);
        expect(rejectedCached.reviewNote).toBe('Missing clear store description.');
    });

    test('normaliza errores HTTP mediante toAdminApiError', async () => {
        http.post = async () => {
            const err = new Error('Forbidden');
            err.status = 403;
            err.data = { error: { code: 'ADMIN_ONLY', message: 'Admin permissions required.' } };
            throw err;
        };

        await expect(adminSellerRequestsModel.approve(401)).rejects.toMatchObject({
            status: 403,
            code: 'ADMIN_ONLY',
            message: 'Admin permissions required. (ADMIN_ONLY)',
        });
    });
});

