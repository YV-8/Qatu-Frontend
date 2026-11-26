import { jest } from '@jest/globals';
import { Observable } from '../../../src/core/observable.js';
import { ADMIN_REQUESTS_STATUS } from '../../../src/viewmodels/admin-seller-requests-vm.js';
import { renderAdminSellerRequests } from '../../../src/views/admin/admin-seller-requests-view.js';

function createMockVm(overrides = {}) {
    const state = new Observable({
        status: ADMIN_REQUESTS_STATUS.LOADING,
        requests: [],
        page: 1,
        totalPages: 1,
        total: 0,
        selectedStatus: '',
        error: null,
        ...overrides,
    });
    return {
        state,
        retry: jest.fn(),
        setStatusFilter: jest.fn(),
        setPage: jest.fn(),
    };
}

describe('admin-seller-requests-view', () => {
    test('renderiza loading, tabla de solicitudes, filtro por estado y paginación', () => {
        const root = document.createElement('div');
        const vm = createMockVm();
        const dispose = renderAdminSellerRequests(root, vm);

        expect(root.querySelector('.admin__skeleton-list')).not.toBeNull();
        expect(root.textContent).toContain('Loading seller requests');

        vm.state.set({
            status: ADMIN_REQUESTS_STATUS.READY,
            requests: [
                {
                    id: 7,
                    name: 'Camila',
                    dateLabel: 'Nov 20, 2026',
                    status: 'PENDING',
                    statusLabel: 'PENDING',
                    statusTone: 'muted',
                },
                {
                    id: 8,
                    name: 'Mateo',
                    dateLabel: 'Nov 21, 2026',
                    status: 'APPROVED',
                    statusLabel: 'APPROVED',
                    statusTone: 'success',
                },
            ],
            page: 1,
            totalPages: 2,
            total: 2,
            selectedStatus: 'PENDING',
            error: null,
        });

        expect(root.querySelector('.admin__count').textContent).toBe('2 requests');
        const links = root.querySelectorAll('.admin-table__link');
        expect(links).toHaveLength(2);
        expect(links[0].getAttribute('href')).toBe('/admin/seller-requests/7');
        expect(links[0].textContent).toBe('Camila');

        const filter = root.querySelector('qatu-filter-select');
        filter.dispatchEvent(new CustomEvent('filter-change', { detail: { value: 'APPROVED' } }));
        expect(vm.setStatusFilter).toHaveBeenCalledWith('APPROVED');

        dispose();
    });

    test('renderiza estado vacío con botón de limpiar filtro y banner de error con reintento', () => {
        const root = document.createElement('div');
        const vm = createMockVm({
            status: ADMIN_REQUESTS_STATUS.EMPTY,
            selectedStatus: 'DENIED',
            total: 0,
        });
        const dispose = renderAdminSellerRequests(root, vm);

        expect(root.textContent).toContain('No requests in this status');
        root.querySelector('.admin__empty button').click();
        expect(vm.setStatusFilter).toHaveBeenCalledWith('');

        vm.state.set({
            ...vm.state.value,
            status: ADMIN_REQUESTS_STATUS.ERROR,
            error: 'Could not load requests.',
        });
        expect(root.querySelector('.admin__error').textContent).toContain('Could not load requests.');
        root.querySelector('.admin__error button').click();
        expect(vm.retry).toHaveBeenCalledTimes(1);

        dispose();
    });
});

