import { Observable } from '../../../src/core/observable.js';
import { createProductRatingVm } from '../../../src/viewmodels/product-rating-vm.js';
import { createRatingTemplate } from '../../../src/views/product-detail/templates/rating-control.js';

describe('rating-control component', () => {
    test('rating control opens, previews stars, submits and offers removal', () => {
        const submitted = [];
        let loads = 0;
        const state = new Observable({
            average: 4,
            count: 2,
            rating: 2,
            busy: false,
            error: '',
            message: '',
        });
        const { element, dispose } = createRatingTemplate({
            state,
            load: () => loads++,
            submit: (rating) => submitted.push(rating),
        });
        const [trigger, panel] = element.children;
        const [, stars, remove] = panel.children;

        expect(panel.hidden).toBe(true);
        element.dispatchEvent(new Event('pointerenter'));
        expect(panel.hidden).toBe(false);
        expect(trigger.getAttribute('aria-expanded')).toBe('true');
        expect(loads).toBe(1);

        stars.children[3].dispatchEvent(new Event('pointerenter'));
        expect(Array.from(stars.children).map((star) => star.textContent)).toEqual(['★', '★', '★', '★', '☆']);

        stars.dispatchEvent(new Event('pointerleave'));
        expect(Array.from(stars.children).map((star) => star.textContent)).toEqual(['★', '★', '☆', '☆', '☆']);

        stars.children[4].click();
        expect(remove.hidden).toBe(false);
        remove.click();
        expect(submitted).toEqual([5, null]);

        state.set({ ...state.value, rating: null, average: 3, count: 1 });
        expect(remove.hidden).toBe(true);
        expect(trigger.textContent).toMatch(/3\.0/);
        dispose();
    });

    test('rating guests go to sign in on selection and restored sessions can rate without reopening the product', async () => {
        const user = new Observable(null);
        let signIns = 0;
        let reads = 0;
        const votes = [];
        const vm = createProductRatingVm({ id: '42', rating: 4, ratingCount: 1 }, {
            userObservable: user,
            onSignIn: () => signIns++,
            service: {
                get: async () => {
                    reads++;
                    return { rating: null };
                },
                save: async (id, rating) => {
                    votes.push([id, rating]);
                    return { averageRating: 4.5, ratingCount: 2 };
                },
            },
        });
        const { element, dispose } = createRatingTemplate(vm);
        const panel = element.children[1];
        const [, stars, , message] = panel.children;

        element.dispatchEvent(new Event('pointerenter'));
        expect(reads).toBe(0);
        expect(message.textContent).toBe('');
        expect(stars.children[4].disabled).toBe(false);
        stars.children[4].click();
        expect(signIns).toBe(1);
        expect(votes).toEqual([]);

        user.set({ id: 'seller-1', role: 'seller', token: 'test-token' });
        await Promise.resolve();
        expect(reads).toBe(1);

        stars.children[4].click();
        await Promise.resolve();
        expect(votes).toEqual([['42', 5]]);
        expect(signIns).toBe(1);

        user.set(null);
        expect(vm.state.value.rating).toBeNull();
        stars.children[0].click();
        expect(signIns).toBe(2);

        dispose();
        user.set({ id: 'another-user' });
        expect(reads).toBe(1);
    });
});

