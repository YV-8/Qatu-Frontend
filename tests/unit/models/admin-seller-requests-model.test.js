import { jest } from '@jest/globals';
import { http } from '../../../src/core/http-client.js';
import { adminSellerRequestsModel } from '../../../src/models/admin-seller-requests-model.js';

describe('admin-seller-requests-model', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    test('lists admin requests with status and pagination using the backend response envelope', async () => {
        // Arrange
        const request = { id: 101, userName: 'Ana', status: 'PENDING', dateRequest: '2026-11-20' };
        const get = jest.spyOn(http, 'get').mockResolvedValue({
            data: [request],
            meta: { page: 2, limit: 10, total: 25 },
        });

        // Act
        const result = await adminSellerRequestsModel.list({ status: 'PENDING', page: 2, limit: 10 });

        // Assert
        expect(get).toHaveBeenCalledWith('/admin/seller-requests', {
            params: { page: 2, limit: 10, status: 'PENDING' },
        });
        expect(result).toEqual({
            items: [request],
            meta: { page: 2, limit: 10, total: 25, totalPages: 3 },
        });
    });

    test('omits the status parameter when listing all requests', async () => {
        // Arrange
        const get = jest.spyOn(http, 'get').mockResolvedValue({
            data: [], meta: { page: 1, limit: 10, total: 0 },
        });

        // Act
        const result = await adminSellerRequestsModel.list();

        // Assert
        expect(get).toHaveBeenCalledWith('/admin/seller-requests', { params: { page: 1, limit: 10 } });
        expect(result.items).toEqual([]);
        expect(result.meta.totalPages).toBe(1);
    });

    test('fetches fresh detail from the admin endpoint even after loading the list', async () => {
        // Arrange
        const detail = {
            id: 202, userName: 'Luis', status: 'APPROVED',
            title: 'Luis Store', description: 'Handmade products', socialNetworks: [],
        };
        const get = jest.spyOn(http, 'get')
            .mockResolvedValueOnce({ data: [{ id: 202, status: 'PENDING' }], meta: { total: 1 } })
            .mockResolvedValueOnce(detail);
        await adminSellerRequestsModel.list();

        // Act
        const result = await adminSellerRequestsModel.getById(202);

        // Assert
        expect(get).toHaveBeenLastCalledWith('/admin/seller-requests/202');
        expect(result).toEqual(detail);
    });

    test('returns null for an empty id without making a request', async () => {
        // Arrange
        const get = jest.spyOn(http, 'get');

        // Act
        const result = await adminSellerRequestsModel.getById('');

        // Assert
        expect(result).toBeNull();
        expect(get).not.toHaveBeenCalled();
    });

    test('returns null for a missing request so the view can show its not-found state', async () => {
        // Arrange
        const get = jest.spyOn(http, 'get').mockRejectedValue(Object.assign(new Error('Not found'), {
            status: 404,
            data: { code: 'SELLER_REQUEST_NOT_FOUND', message: 'Seller request 99999 was not found.' },
        }));

        // Act
        const result = await adminSellerRequestsModel.getById(99999);

        // Assert
        expect(get).toHaveBeenCalledWith('/admin/seller-requests/99999');
        expect(result).toBeNull();
    });

    test.each(['list', 'getById'])('propagates normalized errors from %s', async (method) => {
        // Arrange
        jest.spyOn(http, 'get').mockRejectedValue(Object.assign(new Error('Forbidden'), {
            status: 403,
            data: { error: { code: 'ADMIN_ONLY', message: 'Admin permissions required.' } },
        }));

        // Act
        const result = method === 'list'
            ? adminSellerRequestsModel.list()
            : adminSellerRequestsModel.getById(401);

        // Assert
        await expect(result).rejects.toMatchObject({
            status: 403, code: 'ADMIN_ONLY', message: 'Admin permissions required. (ADMIN_ONLY)',
        });
    });

    test('approves through the admin endpoint', async () => {
        // Arrange
        const decision = { id: 301, status: 'approved' };
        const post = jest.spyOn(http, 'post').mockResolvedValue(decision);

        // Act
        const result = await adminSellerRequestsModel.approve(301);

        // Assert
        expect(post).toHaveBeenCalledWith('/admin/seller-requests/301/approve', {});
        expect(result).toEqual(decision);
    });

    test('rejects through the admin endpoint with a trimmed reason', async () => {
        // Arrange
        const decision = { id: 302, status: 'rejected' };
        const post = jest.spyOn(http, 'post').mockResolvedValue(decision);

        // Act
        const result = await adminSellerRequestsModel.reject(302, '  Missing clear store description.  ');

        // Assert
        expect(post).toHaveBeenCalledWith('/admin/seller-requests/302/reject', {
            reason: 'Missing clear store description.',
        });
        expect(result).toEqual(decision);
    });
});
