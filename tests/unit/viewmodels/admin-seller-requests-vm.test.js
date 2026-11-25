import { jest } from '@jest/globals';
import {
    createAdminSellerRequestsVm,
    ADMIN_REQUESTS_STATUS,
} from '../../../src/viewmodels/admin-seller-requests-vm.js';

describe('admin-seller-requests-vm', () => {
    test('carga solicitudes, formatea fechas/estados y maneja lista vacía y errores', async () => {
        const model = {
            list: jest.fn()
                .mockResolvedValueOnce({
                    items: [
                        { id: 1, userName: 'Ana', dateRequest: '2026-11-18T10:00:00Z', status: 'PENDING' },
                        { id: 2, userName: 'Luis', dateRequest: '2026-11-19', status: 'REJECTED' },
                        { id: 3, userName: '', dateRequest: '', status: 'APPROVED' },
                    ],
                    meta: { page: 1, totalPages: 2, total: 13 },
                })
                .mockResolvedValueOnce({
                    items: [],
                    meta: { page: 1, totalPages: 1, total: 0 },
                })
                .mockRejectedValueOnce(new Error('Network error')),
        };

        const vm = createAdminSellerRequestsVm({ model });
        await vm.load();

        expect(vm.state.value.status).toBe(ADMIN_REQUESTS_STATUS.READY);
        expect(vm.state.value.total).toBe(13);
        expect(vm.state.value.totalPages).toBe(2);
        expect(vm.state.value.requests).toEqual([
            {
                id: 1,
                name: 'Ana',
                dateLabel: 'Nov 18, 2026',
                status: 'PENDING',
                statusLabel: 'PENDING',
                statusTone: 'muted',
            },
            {
                id: 2,
                name: 'Luis',
                dateLabel: 'Nov 19, 2026',
                status: 'REJECTED',
                statusLabel: 'DENIED',
                statusTone: 'danger',
            },
            {
                id: 3,
                name: 'Unknown user',
                dateLabel: 'Not available',
                status: 'APPROVED',
                statusLabel: 'APPROVED',
                statusTone: 'success',
            },
        ]);

        await vm.setStatusFilter('APPROVED');
        expect(model.list).toHaveBeenLastCalledWith({ page: 1, status: 'APPROVED', limit: 10 });
        expect(vm.state.value.status).toBe(ADMIN_REQUESTS_STATUS.EMPTY);

        await vm.setPage(2);
        expect(model.list).toHaveBeenLastCalledWith({ page: 2, status: 'APPROVED', limit: 10 });
        expect(vm.state.value.status).toBe(ADMIN_REQUESTS_STATUS.ERROR);
        expect(vm.state.value.error).toBe('Network error');
    });

    test('descarta respuestas obsoletas si el filtro cambia antes de completar una petición anterior', async () => {
        let resolveSlow;
        let resolveFast;
        const model = {
            list: jest.fn()
                .mockImplementationOnce(() => new Promise((r) => { resolveSlow = r; }))
                .mockImplementationOnce(() => new Promise((r) => { resolveFast = r; })),
        };

        const vm = createAdminSellerRequestsVm({ model });
        const slowLoad = vm.load({ page: 1, status: 'PENDING' });
        const fastLoad = vm.setStatusFilter('APPROVED');

        resolveFast({
            items: [{ id: 10, userName: 'Fast', dateRequest: '2026-11-20', status: 'APPROVED' }],
            meta: { page: 1, totalPages: 1, total: 1 },
        });
        await fastLoad;

        resolveSlow({
            items: [{ id: 9, userName: 'Stale', dateRequest: '2026-11-01', status: 'PENDING' }],
            meta: { page: 1, totalPages: 1, total: 1 },
        });
        await slowLoad;

        expect(vm.state.value.selectedStatus).toBe('APPROVED');
        expect(vm.state.value.requests.map((r) => r.name)).toEqual(['Fast']);
    });
});

