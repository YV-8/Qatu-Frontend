import { Observable } from '../../../src/core/observable.js';
import { createProductCommentsVm } from '../../../src/viewmodels/product-comments-vm.js';
import { createCommentsTemplate } from '../../../src/views/product-detail/templates/comments.js';

const flushPromises = () => new Promise(resolve => setTimeout(resolve, 0));
const comment = (id) => ({ id, content: `Comment ${id}`, authorName: `Buyer ${id}`,
    rating: 5, createdAt: `2026-11-${String(id).padStart(2, '0')}T12:00:00Z` });

describe('paginated comments UI', () => {
    let service;
    let vm;
    let template;

    beforeEach(() => {
        service = { list: jest.fn(), create: jest.fn() };
        vm = createProductCommentsVm(1, { service, userObservable: new Observable({ id: 'buyer' }) });
        template = createCommentsTemplate(vm);
        document.body.append(template.element);
    });

    afterEach(() => {
        template.dispose();
        template.element.remove();
        jest.clearAllMocks();
    });

    test('appends the next page and hides Show more comments after the final page', async () => {
        // Arrange
        service.list.mockResolvedValueOnce({ data: [comment(1), comment(2)], page: 1, limit: 2, total: 3 })
            .mockResolvedValueOnce({ data: [comment(3)], page: 2, limit: 2, total: 3 });
        await vm.load();
        const button = template.element.querySelector('[data-load-more]');
        expect(button.hidden).toBe(false);
        expect(button.textContent).toBe('Show more comments');

        // Act
        button.click();
        await flushPromises();

        // Assert
        expect(service.list.mock.calls).toEqual([[1, { page: 1, limit: 20 }], [1, { page: 2, limit: 2 }]]);
        expect(Array.from(template.element.querySelectorAll('[data-list] li p'), node => node.textContent))
            .toEqual(['Comment 1', 'Comment 2', 'Comment 3']);
        expect(template.element.querySelector('h2').textContent).toBe('Comments (3)');
        expect(button.hidden).toBe(true);
        await vm.loadMore();
        expect(service.list).toHaveBeenCalledTimes(2);
    });

    test('keeps existing comments and blocks repeated requests while loading more', async () => {
        // Arrange
        let finish;
        service.list.mockResolvedValueOnce({ data: [comment(1)], page: 1, limit: 1, total: 2 })
            .mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
        await vm.load();
        const button = template.element.querySelector('[data-load-more]');

        // Act
        button.click();
        button.click();

        // Assert
        expect(button.disabled).toBe(true);
        expect(button.textContent).toBe('Loading more comments…');
        expect(template.element.querySelectorAll('[data-list] li')).toHaveLength(1);
        expect(service.list).toHaveBeenCalledTimes(2);
        finish({ data: [comment(2)], page: 2, limit: 1, total: 2 });
        await flushPromises();
    });

    test('preserves the list on failure and retries the failed page from the retry button', async () => {
        // Arrange
        service.list.mockResolvedValueOnce({ data: [comment(1)], page: 1, limit: 1, total: 2 })
            .mockRejectedValueOnce(new Error('Offline'))
            .mockResolvedValueOnce({ data: [comment(2)], page: 2, limit: 1, total: 2 });
        await vm.load();
        await vm.loadMore();
        expect(template.element.querySelector('[data-load-error]').hidden).toBe(false);
        expect(template.element.querySelectorAll('[data-list] li')).toHaveLength(1);

        // Act
        template.element.querySelector('[data-retry]').click();
        await flushPromises();

        // Assert
        expect(service.list.mock.calls.slice(1)).toEqual([
            [1, { page: 2, limit: 1 }], [1, { page: 2, limit: 1 }],
        ]);
        expect(template.element.querySelector('[data-load-error]').hidden).toBe(true);
        expect(template.element.querySelectorAll('[data-list] li')).toHaveLength(2);
    });

    test('keeps chronological order and avoids duplicating a posted comment in later pages', async () => {
        // Arrange
        service.list.mockResolvedValueOnce({ data: [comment(1)], page: 1, limit: 1, total: 2 })
            .mockResolvedValueOnce({ data: [comment(2)], page: 2, limit: 1, total: 3 })
            .mockResolvedValueOnce({ data: [comment(3)], page: 3, limit: 1, total: 3 });
        service.create.mockResolvedValue(comment(3));
        await vm.load();
        vm.setDraft('Comment 3');
        vm.selectRating(5);
        await vm.submit();

        // Act
        await vm.loadMore();
        await vm.loadMore();

        // Assert
        expect(Array.from(template.element.querySelectorAll('[data-list] li p'), node => node.textContent))
            .toEqual(['Comment 1', 'Comment 2', 'Comment 3']);
        expect(template.element.querySelector('h2').textContent).toBe('Comments (3)');
        expect(template.element.querySelector('[data-load-more]').hidden).toBe(true);
    });
});
