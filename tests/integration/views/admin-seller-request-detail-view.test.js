import { jest } from '@jest/globals';
import { Observable } from '../../../src/core/observable.js';
import { DETAIL_STATUS } from '../../../src/viewmodels/admin-seller-request-detail-vm.js';
import { SELLER_REQUEST_STATUS } from '../../../src/models/admin-seller-requests-model.js';
import { renderAdminSellerRequestDetail } from '../../../src/views/admin/admin-seller-request-detail-view.js';

function createDetailVm(overrides = {}) {
    const state = new Observable({
        status: DETAIL_STATUS.LOADING,
        request: null,
        error: null,
        submitting: false,
        rejectMode: false,
        reason: '',
        actionError: null,
        actionMessage: null,
        ...overrides,
    });
    return {
        state,
        retry: jest.fn(),
        openReject: jest.fn(),
        cancelReject: jest.fn(),
        setReason: jest.fn(),
        approve: jest.fn(),
        confirmReject: jest.fn(),
        clearMessage: jest.fn(),
    };
}

const pendingRequest = {
    id: 14,
    userId: 99,
    userName: 'Elena Quispe',
    title: 'Cerámica Elena',
    phoneNumber: '+591 71234567',
    description: 'Vendo cerámica artesanal producida en Cochabamba.',
    socialNetworks: [{ name: 'Instagram', url: 'https://instagram.com/elena' }],
    dateLabel: 'Nov 20, 2026',
    status: SELLER_REQUEST_STATUS.PENDING,
    statusLabel: 'PENDING',
    statusTone: 'muted',
    reviewNote: null,
};

describe('admin-seller-request-detail-view (FE-US-11)', () => {
    test('renderiza loading, not found y error con reintento', () => {
        const root = document.createElement('div');
        const vm = createDetailVm();
        const dispose = renderAdminSellerRequestDetail(root, vm);

        expect(root.querySelector('.admin__skeleton-list')).not.toBeNull();

        vm.state.set({ ...vm.state.value, status: DETAIL_STATUS.NOT_FOUND });
        expect(root.textContent).toContain('Request not found');

        vm.state.set({ ...vm.state.value, status: DETAIL_STATUS.ERROR, error: 'Failed to load' });
        expect(root.querySelector('.admin__error').textContent).toContain('Failed to load');
        root.querySelector('.admin__error button').click();
        expect(vm.retry).toHaveBeenCalledTimes(1);

        dispose();
    });

    test('permite aceptar o rechazar con motivo una solicitud pendiente y oculta acciones si ya fue revisada', () => {
        const root = document.createElement('div');
        const vm = createDetailVm({
            status: DETAIL_STATUS.READY,
            request: pendingRequest,
        });
        const dispose = renderAdminSellerRequestDetail(root, vm);

        expect(root.textContent).toContain('Elena Quispe');
        expect(root.textContent).toContain('Cerámica Elena');
        expect(root.textContent).toContain('Instagram: https://instagram.com/elena');

        const acceptBtn = root.querySelector('.admin-btn--accept');
        const rejectBtn = root.querySelector('.admin-btn--reject');
        acceptBtn.click();
        expect(vm.approve).toHaveBeenCalledTimes(1);

        rejectBtn.click();
        expect(vm.openReject).toHaveBeenCalledTimes(1);

        // Open reject box
        vm.state.set({ ...vm.state.value, rejectMode: true, reason: '' });
        const textarea = root.querySelector('#reject-reason-input');
        expect(textarea).not.toBeNull();

        textarea.value = 'Missing clear product photos.';
        textarea.dispatchEvent(new Event('input'));
        expect(vm.setReason).toHaveBeenCalledWith('Missing clear product photos.');

        // Updating reason preserves textarea element and updates counter
        vm.state.set({ ...vm.state.value, reason: 'Missing clear product photos.' });
        expect(root.querySelector('#reject-reason-input')).toBe(textarea);
        expect(root.querySelector('.admin-detail__counter').textContent).toBe('29 / 500');

        const rejectBoxButtons = root.querySelectorAll('.admin-detail__reject-box .admin-btn');
        rejectBoxButtons[0].click();
        expect(vm.confirmReject).toHaveBeenCalledTimes(1);
        rejectBoxButtons[1].click();
        expect(vm.cancelReject).toHaveBeenCalledTimes(1);

        // Denied request shows rejection reason and hides action buttons
        vm.state.set({
            ...vm.state.value,
            rejectMode: false,
            actionMessage: 'Saved: Elena Quispe request rejected.',
            request: {
                ...pendingRequest,
                status: SELLER_REQUEST_STATUS.DENIED,
                statusLabel: 'DENIED',
                statusTone: 'danger',
                reviewNote: 'Missing clear product photos.',
            },
        });

        expect(root.querySelector('.admin__success').textContent).toContain('Saved: Elena Quispe request rejected.');
        expect(root.textContent).toContain('Missing clear product photos.');
        expect(root.querySelector('.admin-detail__actions')).toBeNull();

        dispose();
    });
});

