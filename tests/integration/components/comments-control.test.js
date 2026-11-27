import { createCommentsControl } from '../../../src/components/comments/comments-control.js';

describe('comments-control rendering', () => {
    let control;
    let state;
    let onRetry;
    let onLoadMore;

    beforeEach(() => {
        state = {
            comments: [], draft: '', rating: null, authorName: 'You', isAuthenticated: false,
            busy: false, loading: false, alreadySubmitted: false, purchaseRequired: false,
            message: '', error: '', loadError: '',
        };
        onRetry = jest.fn();
        onLoadMore = jest.fn();
        control = createCommentsControl({ onRetry, onLoadMore });
        document.body.append(control.element);
    });

    afterEach(() => {
        control.element.remove();
        jest.clearAllMocks();
    });

    test('renders an invitation to ask the first question when there are no comments', () => {
        // Arrange
        const { element, update } = control;

        // Act
        update(state);

        // Assert
        expect(element.isConnected).toBe(true);
        expect(element.getAttribute('aria-label')).toBe('Product comments');
        expect(element.querySelector('h2').textContent).toBe('Comments (0)');
        expect(element.querySelector('[data-empty]').hidden).toBe(false);
        expect(element.querySelector('[data-empty]').textContent)
            .toBe('No comments yet. Start the conversation.');
        expect(element.querySelector('[aria-label="Comments"]').children).toHaveLength(0);
        expect(element.querySelector('[data-load-error]').hidden).toBe(true);
        expect(element.querySelector('[data-submit]').textContent).toBe('Sign in to comment');
    });

    test('renders each comment with its author, content, rating and date in a flat list', () => {
        // Arrange
        const { element, update } = control;
        state.comments = [
            { authorName: 'Buyer One', content: 'Good product.', rating: 4, createdAt: '2026-11-21T12:00:00Z' },
            { authorName: 'Buyer Two', content: 'Works well.', rating: 5, createdAt: '2026-11-20T12:00:00Z' },
        ];

        // Act
        update(state);

        // Assert
        const list = element.querySelector('[aria-label="Comments"]');
        expect(element.querySelector('h2').textContent).toBe('Comments (2)');
        expect(element.querySelector('[data-empty]').hidden).toBe(true);
        expect(list.children).toHaveLength(2);
        expect(list.querySelectorAll('ul')).toHaveLength(0);
        state.comments.forEach((comment, index) => {
            const item = list.children[index];
            expect(item.querySelector('strong').textContent).toBe(comment.authorName);
            expect(item.querySelector('p').textContent).toBe(comment.content);
            expect(item.querySelector('[aria-label="' + comment.rating + ' out of 5 stars"]').textContent)
                .toBe('★'.repeat(comment.rating) + '☆'.repeat(5 - comment.rating));
            expect(item.querySelector('time').dateTime).toBe(new Date(comment.createdAt).toISOString());
            expect(item.querySelector('time').textContent)
                .toBe(new Date(comment.createdAt).toLocaleDateString('en-US'));
        });
    });

    test('renders comment content as plain text instead of HTML', () => {
        // Arrange
        const { element, update } = control;
        const content = '<img src=x onerror=alert(1)>';
        state.comments = [{ authorName: '<b>Buyer</b>', content, rating: 5 }];

        // Act
        update(state);

        // Assert
        const item = element.querySelector('[data-list] li');
        expect(item.querySelector('p').textContent).toBe(content);
        expect(item.querySelector('strong').textContent).toBe('<b>Buyer</b>');
        expect(item.querySelector('img, b')).toBeNull();
    });

    test('shows loading feedback and hides the empty invitation while loading', () => {
        // Arrange
        const { element, update } = control;
        state.loading = true;

        // Act
        update(state);

        // Assert
        expect(element.querySelector('[data-status]').textContent).toBe('Loading comments…');
        expect(element.querySelector('[data-list]').getAttribute('aria-busy')).toBe('true');
        expect(element.querySelector('[data-empty]').hidden).toBe(true);
        expect(element.querySelector('[data-load-error]').hidden).toBe(true);
    });

    test('shows an unavailable notice and retry button instead of the empty invitation on failure', () => {
        // Arrange
        const { element, update } = control;
        state.loadError = 'Unable to load comments';

        // Act
        update(state);

        // Assert
        const notice = element.querySelector('[data-load-error]');
        expect(notice.hidden).toBe(false);
        expect(notice.querySelector('h3').textContent).toBe('Comments are temporarily unavailable');
        expect(notice.querySelector('span').textContent)
            .toBe('We can’t load the conversation right now. Please try again later.');
        expect(notice.querySelector('button').textContent).toBe('Try again');
        expect(notice.querySelector('button').disabled).toBe(false);
        expect(element.querySelector('[data-empty]').hidden).toBe(true);
    });

    test('invokes the retry callback when the user clicks Try again', () => {
        // Arrange
        state.loadError = 'Unable to load comments';
        control.update(state);
        const retry = control.element.querySelector('[data-retry]');

        // Act
        retry.click();

        // Assert
        expect(onRetry).toHaveBeenCalledTimes(1);
    });
});
