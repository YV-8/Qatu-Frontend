import { createProductRatingVm } from '../../../src/viewmodels/product-rating-vm.js';

describe('product-rating-vm', () => {
    test('product ratings update the summary after saving and deleting, preserving it on rejection', async () => {
        const calls = [];
        const vm = createProductRatingVm({ id: '42', rating: 4, ratingCount: 2 }, {
            service: {
                get: async () => ({ rating: 3 }),
                save: async (id, rating) => {
                    calls.push([id, rating]);
                    if (rating === 1) throw { status: 400, data: { message: 'You cannot rate this product.' } };
                    return { averageRating: 4.5, ratingCount: 2 };
                },
                remove: async (id) => {
                    calls.push([id, null]);
                    return { averageRating: 4, ratingCount: 1 };
                },
            },
        });

        await vm.load();
        expect(vm.state.value.rating).toBe(3);

        expect(await vm.submit(5)).toBe(true);
        expect(vm.state.value.average).toBe(4.5);
        expect(vm.state.value.rating).toBe(5);

        expect(await vm.submit(1)).toBe(false);
        expect(vm.state.value.average).toBe(4.5);
        expect(vm.state.value.rating).toBe(5);
        expect(vm.state.value.error).toBe('You cannot rate this product.');

        expect(await vm.submit(null)).toBe(true);
        expect(vm.state.value.rating).toBeNull();
        expect(vm.state.value.count).toBe(1);
        expect(calls).toEqual([['42', 5], ['42', 1], ['42', null]]);
    });

    test('product ratings ignore stale initial reads and prevent duplicate submissions', async () => {
        let finishRead;
        let finishSave;
        let saves = 0;
        const vm = createProductRatingVm({ id: '42', rating: 4, ratingCount: 1 }, {
            service: {
                get: () => new Promise((resolve) => {
                    finishRead = resolve;
                }),
                save: () => {
                    saves += 1;
                    return new Promise((resolve) => {
                        finishSave = resolve;
                    });
                },
            },
        });

        const read = vm.load();
        const save = vm.submit(5);
        expect(vm.state.value.busy).toBe(true);
        expect(await vm.submit(2)).toBe(false);

        finishRead({ rating: 1 });
        await read;
        expect(vm.state.value.rating).toBeNull();

        finishSave({ averageRating: 4.5, ratingCount: 2 });
        await save;
        expect(vm.state.value.rating).toBe(5);
        expect(saves).toBe(1);
    });
});

