import { jest } from '@jest/globals';
import {
    createAdminSellerRequestDetailVm,
    DETAIL_STATUS,
} from '../../../src/viewmodels/admin-seller-request-detail-vm.js';
import { SELLER_REQUEST_STATUS } from '../../../src/models/admin-seller-requests-model.js';

describe('admin-seller-request-detail-vm (FE-US-11)', () => {
    const sampleRequest = {
        id: 14,
        userId: 99,
        userName: 'Elena Quispe',
        title: 'Cerámica Elena',
        phoneNumber: '+591 71234567',
        description: 'Vendo cerámica artesanal producida en Cochabamba.',
        socialNetworks: [
            { name: 'Instagram', url: 'https://instagram.com/elena' },
            { name: 'TikTok', url: '' },
        ],
        dateRequest: '2026-11-20T12:00:00Z',
        status: 'PENDING',
    };

    test('load maneja READY, NOT_FOUND, ERROR y retry', async () => {
        const model = {
            getById: jest.fn()
                .mockResolvedValueOnce(sampleRequest)
                .mockResolvedValueOnce(null)
                .mockRejectedValueOnce(new Error('Server unavailable'))
                .mockResolvedValueOnce(sampleRequest),
        };

        const vm = createAdminSellerRequestDetailVm({ model });

        await vm.load(14);
        expect(vm.state.value.status).toBe(DETAIL_STATUS.READY);
        expect(vm.state.value.request).toMatchObject({
            id: 14,
            userName: 'Elena Quispe',
            title: 'Cerámica Elena',
            status: SELLER_REQUEST_STATUS.PENDING,
            socialNetworks: [{ name: 'Instagram', url: 'https://instagram.com/elena' }],
        });

        await vm.load(404);
        expect(vm.state.value.status).toBe(DETAIL_STATUS.NOT_FOUND);

        await vm.load(14);
        expect(vm.state.value.status).toBe(DETAIL_STATUS.ERROR);
        expect(vm.state.value.error).toBe('Server unavailable');

        await vm.retry();
        expect(vm.state.value.status).toBe(DETAIL_STATUS.READY);
        expect(model.getById).toHaveBeenLastCalledWith(14);
    });

    test('approve actualiza el estado a APPROVED, previene doble envío y reporta errores', async () => {
        let resolveApprove;
        const model = {
            getById: jest.fn().mockResolvedValue(sampleRequest),
            approve: jest.fn()
                .mockImplementationOnce(() => new Promise((r) => { resolveApprove = r; }))
                .mockRejectedValueOnce(new Error('Already reviewed')),
        };

        const vm = createAdminSellerRequestDetailVm({ model });
        await vm.load(14);

        const firstApprove = vm.approve();
        expect(vm.state.value.submitting).toBe(true);
        // Second call while submitting is ignored
        await vm.approve();
        expect(model.approve).toHaveBeenCalledTimes(1);

        resolveApprove({ ok: true });
        await firstApprove;

        expect(vm.state.value.submitting).toBe(false);
        expect(vm.state.value.request.status).toBe(SELLER_REQUEST_STATUS.APPROVED);
        expect(vm.state.value.request.statusLabel).toBe('APPROVED');
        expect(vm.state.value.actionMessage).toContain('Elena Quispe approved as a seller');

        vm.clearMessage();
        expect(vm.state.value.actionMessage).toBeNull();

        await vm.approve();
        expect(vm.state.value.actionError).toBe('Already reviewed');
    });

    test('confirmReject valida longitud de motivo (10-500), envía reject y actualiza estado a DENIED', async () => {
        const model = {
            getById: jest.fn().mockResolvedValue(sampleRequest),
            reject: jest.fn()
                .mockResolvedValueOnce({ ok: true })
                .mockRejectedValueOnce(new Error('Conflict while rejecting')),
        };

        const vm = createAdminSellerRequestDetailVm({ model });
        await vm.load(14);

        vm.openReject();
        expect(vm.state.value.rejectMode).toBe(true);

        vm.setReason('Too short');
        await vm.confirmReject();
        expect(vm.state.value.actionError).toMatch(/between 10 and 500 characters/);
        expect(model.reject).not.toHaveBeenCalled();

        vm.setReason('a'.repeat(501));
        await vm.confirmReject();
        expect(vm.state.value.actionError).toMatch(/between 10 and 500 characters/);
        expect(model.reject).not.toHaveBeenCalled();

        vm.cancelReject();
        expect(vm.state.value.rejectMode).toBe(false);
        expect(vm.state.value.reason).toBe('');
        expect(vm.state.value.actionError).toBeNull();

        vm.openReject();
        vm.setReason('   Store catalog details are incomplete and lack valid verification.   ');
        await vm.confirmReject();

        expect(model.reject).toHaveBeenCalledWith(
            14,
            'Store catalog details are incomplete and lack valid verification.',
        );
        expect(vm.state.value.rejectMode).toBe(false);
        expect(vm.state.value.reason).toBe('');
        expect(vm.state.value.request.status).toBe(SELLER_REQUEST_STATUS.DENIED);
        expect(vm.state.value.request.reviewNote).toBe(
            'Store catalog details are incomplete and lack valid verification.',
        );
        expect(vm.state.value.actionMessage).toContain('Elena Quispe request rejected');

        vm.openReject();
        vm.setReason('Valid rejection reason of sufficient length.');
        await vm.confirmReject();
        expect(vm.state.value.actionError).toBe('Conflict while rejecting');
    });
});

