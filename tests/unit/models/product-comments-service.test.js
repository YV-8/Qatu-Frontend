import { http } from '../../../src/core/http-client.js';
import { productCommentsService } from '../../../src/models/product-comments-service.js';

describe('product-comments-service', () => {
    const originalGet = http.get;

    afterEach(() => {
        http.get = originalGet;
    });

    test('normalizes comment DTOs from the backend', async () => {
        http.get = async () => [
            {
                id: 42,
                productId: 1,
                body: 'A real DTO',
                rating: 3,
                author: { id: 'buyer', name: 'Buyer' },
                createdAt: '2026-11-21T00:00:00Z',
            },
        ];
        const loaded = await productCommentsService.list(1);
        expect(loaded[0].content).toBe('A real DTO');
        expect(loaded[0].authorId).toBe('buyer');
        expect(loaded[0].authorName).toBe('Buyer');
        expect(loaded[0].rating).toBe(3);
    });
});

