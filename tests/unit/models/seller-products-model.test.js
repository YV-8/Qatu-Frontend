import { http } from '../../../src/core/http-client.js';
import { sellerProductsModel } from '../../../src/models/seller-products-model.js';

describe('seller-products-model', () => {
    const originalGet = http.get;

    afterEach(() => {
        http.get = originalGet;
    });

    test('devuelve vacío ante 403 sin exponer productos hardcodeados', async () => {
        http.get = async () => {
            const err = new Error('Forbidden');
            err.status = 403;
            throw err;
        };

        const items = await sellerProductsModel.list();
        expect(items).toEqual([]);
    });
});

