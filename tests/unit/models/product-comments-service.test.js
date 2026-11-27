import { http } from '../../../src/core/http-client.js';
import { productCommentsService } from '../../../src/models/product-comments-service.js';

describe('product-comments-service', () => {
    const originalGet = http.get;

    afterEach(() => {
        http.get = originalGet;
    });

    test('requests a page and maps comment DTOs while preserving pagination metadata', async () => {
        // Arrange
        http.get = jest.fn().mockResolvedValue({
            data: [{ id: 42, productId: 1, body: 'A real DTO', rating: 3,
                author: { id: 'buyer', name: 'Buyer' }, createdAt: '2026-11-21T00:00:00Z' }],
            page: 2, limit: 20, total: 21,
        });

        // Act
        const loaded = await productCommentsService.list(1, { page: 2, limit: 20 });

        // Assert
        expect(http.get).toHaveBeenCalledWith('/products/1/comments', { params: { page: 2, limit: 20 } });
        expect(loaded).toEqual({ data: [{ id: 42, content: 'A real DTO', rating: 3,
            authorId: 'buyer', authorName: 'Buyer', createdAt: '2026-11-21T00:00:00Z' }],
            page: 2, limit: 20, total: 21 });
    });

    test('defaults to the first page with twenty comments', async () => {
        // Arrange
        http.get = jest.fn().mockResolvedValue({ data: [], page: 1, limit: 20, total: 0 });

        // Act
        const loaded = await productCommentsService.list(1);

        // Assert
        expect(http.get).toHaveBeenCalledWith('/products/1/comments', { params: { page: 1, limit: 20 } });
        expect(loaded.data).toEqual([]);
    });
});
