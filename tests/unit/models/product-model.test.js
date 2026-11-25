import { http } from '../../../src/core/http-client.js';
import { productsService } from '../../../src/models/products-service.js';
import { getActiveSellerKey, productModel, invalidateOwnProductsCache } from '../../../src/models/product-model.js';
import { setSession, clearSession } from '../../../src/viewmodels/session-store.js';
import { USER_ROLES } from '../../../src/config/roles.js';

describe('product-model', () => {
    const originalGet = http.get;
    const originalList = productsService.list;

    afterEach(() => {
        http.get = originalGet;
        productsService.list = originalList;
        invalidateOwnProductsCache();
        clearSession();
    });

    test('getActiveSellerKey identifica vendedores autenticados y productModel protege contra auto-compra', () => {
        clearSession();
        expect(getActiveSellerKey()).toBe('');
        expect(productModel.isOwnProductSync('10')).toBe(false);

        setSession({
            token: 'tok-seller',
            user: {
                id: '10000000-0000-0000-0000-000000000001',
                externalId: 'ext-seller',
                role: USER_ROLES.SELLER,
            },
        });
        expect(getActiveSellerKey()).toBe('ext-seller');

        setSession({
            token: 'tok-buyer',
            user: { id: '2', externalId: 'ext-buyer', role: USER_ROLES.BUYER },
        });
        expect(getActiveSellerKey()).toBe('');
    });

    test('el catálogo cachea el 403 de /seller/products para no repetir errores en consola', async () => {
        invalidateOwnProductsCache();
        let sellerProductsCalls = 0;

        http.get = async (path) => {
            if (path === '/seller/products') {
                sellerProductsCalls += 1;
                const err = new Error('Forbidden');
                err.status = 403;
                throw err;
            }
            return [];
        };
        productsService.list = async () => ({
            items: [{ id: '1', name: 'Aguayo', price: 25, stock: 3 }],
            total: 1,
        });

        setSession({
            token: 'seller-jwt',
            user: { id: 9, externalId: 'ext-marce', name: 'Marce', role: USER_ROLES.SELLER },
        });

        const first = await productModel.list({ page: 1, pageSize: 12 });
        const second = await productModel.list({ page: 1, pageSize: 12 });

        expect(first.items).toHaveLength(1);
        expect(second.items).toHaveLength(1);
        expect(sellerProductsCalls).toBe(1);
    });
});

