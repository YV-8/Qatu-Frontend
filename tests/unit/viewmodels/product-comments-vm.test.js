import { Observable } from '../../../src/core/observable.js';
import { createProductCommentsVm } from '../../../src/viewmodels/product-comments-vm.js';

function setup(overrides = {}) {
    const userObservable = new Observable({ id: 'buyer', name: 'Buyer' });
    const service = {
        list: async () => ({ data: [], page: 1, limit: 20, total: 0 }),
        create: async (_, payload) => ({
            id: 'new',
            content: payload.body,
            rating: payload.rating,
            authorName: 'Buyer',
        }),
    };
    return createProductCommentsVm('product', { userObservable, service, ...overrides });
}

describe('product-comments-vm', () => {
    test('requires login before sending a comment', async () => {
        let prompts = 0;
        let requests = 0;
        const vm = setup({
            userObservable: new Observable(null),
            onSignIn: () => prompts++,
            service: {
                create: async () => {
                    requests++;
                },
            },
        });
        vm.setDraft('A question');
        expect(await vm.submit()).toBe(false);
        expect(prompts).toBe(1);
        expect(requests).toBe(0);
        expect(vm.state.value.comments).toHaveLength(0);
        vm.dispose();
    });

    test('limits draft to 500, rejects whitespace, and sends body and rating together and appends without reloading', async () => {
        let loads = 0;
        const vm = setup({
            service: {
                list: async () => {
                    loads++;
                    return { data: [{ id: 'old', content: 'Existing' }], page: 1, limit: 20, total: 1 };
                },
                create: async (id, payload) => {
                    expect(id).toBe('product');
                    expect(payload).toEqual({ body: 'Can I choose a color?', rating: 4 });
                    return { id: 'new', content: payload.body, rating: payload.rating };
                },
            },
        });
        await vm.load();
        vm.setDraft('x'.repeat(501));
        expect(vm.state.value.draft).toHaveLength(500);
        vm.setDraft('  ');
        expect(await vm.submit()).toBe(false);
        vm.setDraft(' Can I choose a color? ');
        vm.selectRating(4);
        expect(await vm.submit()).toBe(true);
        expect(vm.state.value.comments.map((c) => c.content)).toEqual(['Existing', 'Can I choose a color?']);
        expect(vm.state.value.draft).toBe('');
        expect(loads).toBe(1);
        expect(vm.state.value.rating).toBeNull();
        expect(vm.state.value.alreadySubmitted).toBe(true);
        expect(await vm.submit()).toBe(false);
        vm.dispose();
    });

    test('retains the draft and list when posting fails', async () => {
        const vm = setup({
            service: {
                create: async () => {
                    throw { status: 500 };
                },
            },
        });
        vm.setDraft('Question');
        vm.selectRating(5);
        expect(await vm.submit()).toBe(false);
        expect(vm.state.value.draft).toBe('Question');
        expect(vm.state.value.comments).toHaveLength(0);
        expect(vm.state.value.error).toMatch(/try again/i);
        vm.dispose();
    });

    test('blocks duplicate submissions and ignores completion after an account change', async () => {
        let finish;
        let calls = 0;
        const userObservable = new Observable({ id: 'buyer' });
        const vm = setup({
            userObservable,
            service: {
                create: () => {
                    calls++;
                    return new Promise((resolve) => {
                        finish = resolve;
                    });
                },
            },
        });
        vm.setDraft('Question');
        vm.selectRating(5);
        const pending = vm.submit();
        expect(await vm.submit()).toBe(false);
        expect(calls).toBe(1);
        userObservable.set(null);
        finish({ id: 'new', content: 'Question' });
        expect(await pending).toBe(false);
        expect(vm.state.value.comments).toHaveLength(0);
        expect(vm.state.value.busy).toBe(false);
        vm.dispose();
    });

    test('unavailable endpoint reports an error and late loads after disposal are ignored', async () => {
        const vm = setup({
            service: {
                list: async () => {
                    throw { status: 404 };
                },
            },
        });
        await vm.load();
        expect(vm.state.value.loadError).toBe('Comments are not available yet.');
        vm.dispose();

        let finish;
        const other = setup({
            service: {
                list: () => new Promise((resolve) => {
                    finish = resolve;
                }),
            },
        });
        const pending = other.load();
        other.dispose();
        finish({ data: [{ id: 'late', content: 'Late' }], page: 1, limit: 20, total: 1 });
        await pending;
        expect(other.state.value.comments).toHaveLength(0);
    });

    test('requires an explicit rating, validates the range, and cancel clears both inputs', async () => {
        const vm = setup();
        vm.setDraft('A review');
        expect(await vm.submit()).toBe(false);
        expect(vm.state.value.error).toMatch(/Select a rating/);
        for (const rating of [0, 6, 2.5, '5']) vm.selectRating(rating);
        expect(vm.state.value.rating).toBeNull();
        vm.selectRating(3);
        vm.cancel();
        expect(vm.state.value.rating).toBeNull();
        expect(vm.state.value.draft).toBe('');
        vm.dispose();
    });

    test('purchase rejection keeps draft and stars and shows a dedicated notice', async () => {
        const vm = setup({
            service: {
                create: async () => {
                    throw { status: 403, code: 'PURCHASE_REQUIRED' };
                },
            },
        });
        vm.setDraft('My experience');
        vm.selectRating(4);
        expect(await vm.submit()).toBe(false);
        expect(vm.state.value.purchaseRequired).toBe(true);
        expect(vm.state.value.error).toMatch(/purchase this product/);
        expect(vm.state.value.draft).toBe('My experience');
        expect(vm.state.value.rating).toBe(4);
        expect(vm.state.value.comments).toEqual([]);
        vm.dispose();
    });

    test('handles duplicate reviews and rate limiting without fabricating a saved comment', async () => {
        for (const error of [{ status: 409, code: 'COMMENT_ALREADY_EXISTS' }, { status: 429 }]) {
            const vm = setup({
                service: {
                    create: async () => {
                        throw error;
                    },
                },
            });
            vm.setDraft('My review');
            vm.selectRating(5);
            expect(await vm.submit()).toBe(false);
            expect(vm.state.value.alreadySubmitted).toBe(error.status === 409);
            expect(vm.state.value.draft).toBe('My review');
            expect(vm.state.value.comments).toHaveLength(0);
            vm.dispose();
        }
    });

    test('recognizes an existing submission from the list after reload or session restoration', async () => {
        const userObservable = new Observable(null);
        const vm = setup({
            userObservable,
            service: { list: async () => ({ data: [{ id: 1, content: 'Saved', rating: 4, authorId: 'buyer' }], page: 1, limit: 20, total: 1 }) },
        });
        await vm.load();
        expect(vm.state.value.alreadySubmitted).toBe(false);
        userObservable.set({ id: 'buyer', name: 'Buyer' });
        expect(vm.state.value.alreadySubmitted).toBe(true);
        expect(await vm.submit()).toBe(false);
        userObservable.set(null);
        expect(vm.state.value.alreadySubmitted).toBe(false);
        vm.dispose();
    });
});

