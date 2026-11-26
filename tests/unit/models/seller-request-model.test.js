import { http } from '../../../src/core/http-client.js';
import { setSession, clearSession } from '../../../src/viewmodels/session-store.js';
import { USER_ROLES } from '../../../src/config/roles.js';
import {
    SELLER_REQUEST_STATUS,
    normalizeSellerRequestStatus,
    toSellerRequestError,
    resetSellerRequestCache,
    sellerRequestModel,
} from '../../../src/models/seller-request-model.js';

describe('seller-request-model', () => {
    const originalPost = http.post;
    const originalGet = http.get;

    beforeEach(() => {
        resetSellerRequestCache();
        clearSession();
    });

    afterEach(() => {
        http.post = originalPost;
        http.get = originalGet;
        resetSellerRequestCache();
        clearSession();
    });

    test('normalizeSellerRequestStatus maps numeric and string statuses consistently', () => {
        expect(normalizeSellerRequestStatus(2)).toBe(SELLER_REQUEST_STATUS.APPROVED);
        expect(normalizeSellerRequestStatus(3)).toBe(SELLER_REQUEST_STATUS.DENIED);
        expect(normalizeSellerRequestStatus(4)).toBe(SELLER_REQUEST_STATUS.DENIED);
        expect(normalizeSellerRequestStatus(0)).toBe(SELLER_REQUEST_STATUS.SENT);
        expect(normalizeSellerRequestStatus('approved')).toBe(SELLER_REQUEST_STATUS.APPROVED);
        expect(normalizeSellerRequestStatus('REJECTED')).toBe(SELLER_REQUEST_STATUS.DENIED);
        expect(normalizeSellerRequestStatus('denied')).toBe(SELLER_REQUEST_STATUS.DENIED);
        expect(normalizeSellerRequestStatus('PENDING')).toBe(SELLER_REQUEST_STATUS.SENT);
        expect(normalizeSellerRequestStatus(null)).toBe(SELLER_REQUEST_STATUS.SENT);
    });

    test('submit trims payload, filters invalid social networks, normalizes record, and caches it per user', async () => {
        setSession({
            token: 'buyer-jwt',
            user: { id: 10, externalId: 'ext-10', role: USER_ROLES.BUYER },
        });

        let getCalls = 0;
        http.post = async (path, body) => {
            expect(path).toBe('/seller-requests');
            expect(body).toEqual({
                title: 'Mi Tienda',
                phoneNumber: '+591 70000001',
                description: 'Artesanías bolivianas hechas a mano.',
                socialNetworks: [{ name: 'Instagram', url: 'https://instagram.com/mitienda' }],
            });
            return {
                sellerRequestId: 55,
                Title: 'Mi Tienda',
                PhoneNumber: '+591 70000001',
                SocialNetworks: [{ Name: 'Instagram', Url: 'https://instagram.com/mitienda' }],
                Description: 'Artesanías bolivianas hechas a mano.',
                Status: 'PENDING',
                CreatedAt: '2026-11-20T12:00:00Z',
            };
        };
        http.get = async () => {
            getCalls += 1;
            return null;
        };

        const record = await sellerRequestModel.submit({
            title: '  Mi Tienda  ',
            phoneNumber: '  +591 70000001  ',
            socialNetworks: [
                { name: 'Instagram', url: 'https://instagram.com/mitienda' },
                { name: 'TikTok', url: '   ' },
            ],
            description: '  Artesanías bolivianas hechas a mano.  ',
        });

        expect(record).toMatchObject({
            id: 55,
            title: 'Mi Tienda',
            phoneNumber: '+591 70000001',
            socialNetworks: [{ name: 'Instagram', url: 'https://instagram.com/mitienda' }],
            status: SELLER_REQUEST_STATUS.SENT,
        });

        const cached = await sellerRequestModel.getMyLatest();
        expect(cached).toEqual(record);
        expect(getCalls).toBe(0);

        // Changing active user clears the cached request
        setSession({
            token: 'other-jwt',
            user: { id: 99, externalId: 'ext-99', role: USER_ROLES.BUYER },
        });
        const otherResult = await sellerRequestModel.getMyLatest();
        expect(getCalls).toBe(1);
        expect(otherResult).toBeNull();
    });

    test('getMyLatest picks the newest request from /seller-requests/mine and handles 404 gracefully', async () => {
        setSession({
            token: 'buyer-jwt',
            user: { id: 15, externalId: 'ext-15', role: USER_ROLES.BUYER },
        });

        http.get = async (path) => {
            expect(path).toBe('/seller-requests/mine');
            return {
                data: [
                    { id: 1, description: 'Old rejected', status: 'DENIED', createdAt: '2026-10-01T10:00:00Z', reviewNote: 'Incomplete' },
                    { id: 2, description: 'Newest pending', status: 'PENDING', createdAt: '2026-11-10T10:00:00Z' },
                ],
            };
        };

        const latest = await sellerRequestModel.getMyLatest();
        expect(latest.id).toBe(2);
        expect(latest.status).toBe(SELLER_REQUEST_STATUS.SENT);

        resetSellerRequestCache();
        http.get = async () => {
            const err = new Error('Not found');
            err.status = 404;
            throw err;
        };
        expect(await sellerRequestModel.getMyLatest()).toBeNull();
    });

    test('toSellerRequestError formats 422 details, 409 conflicts, and 401/403 fallbacks', () => {
        const err422 = toSellerRequestError({
            status: 422,
            data: { details: [{ message: 'Invalid phone.' }, { message: 'Description too short.' }] },
        });
        expect(err422.message).toBe('Invalid phone. Description too short.');
        expect(err422.isConflict).toBe(false);

        const errLimit = toSellerRequestError({
            status: 409,
            data: { error: { code: 'REAPPLICATION_LIMIT_REACHED', message: 'Max limit' } },
        });
        expect(errLimit.isConflict).toBe(true);
        expect(errLimit.message).toMatch(/maximum of 3 re-applications/i);

        const errPending = toSellerRequestError({
            status: 409,
            data: { error: { code: 'SELLER_REQUEST_ALREADY_PENDING' } },
        });
        expect(errPending.message).toMatch(/already have a pending seller request/i);

        const errSeller = toSellerRequestError({
            status: 409,
            data: { error: { code: 'USER_ALREADY_SELLER' } },
        });
        expect(errSeller.message).toMatch(/already has seller permissions/i);

        const errGeneric409 = toSellerRequestError({ status: 409, message: 'HTTP 409' });
        expect(errGeneric409.message).toMatch(/Conflict \(409\)/i);

        expect(toSellerRequestError({ status: 401 }).message).toMatch(/session has expired/i);
        expect(toSellerRequestError({ status: 403 }).message).toMatch(/Only buyer accounts/i);
    });
});

