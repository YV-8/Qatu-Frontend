import { jest } from '@jest/globals';
import { Observable } from '../../../src/core/observable.js';
import { SELLER_REQUEST_VM_STATUS } from '../../../src/viewmodels/seller-request-vm.js';
import { renderSellerRequest } from '../../../src/views/seller-request/seller-request-view.js';

function createMockVm(overrides = {}) {
    const state = new Observable({
        status: SELLER_REQUEST_VM_STATUS.IDLE,
        applicantName: 'Camila',
        applicantEmail: 'camila@qatu.bo',
        titleError: null,
        phoneError: null,
        socialErrors: [],
        fieldError: null,
        submitError: null,
        isConflict: false,
        submittedRequest: null,
        ...overrides,
    });
    return {
        state,
        clearFieldError: jest.fn(),
        submit: jest.fn(),
        dispose: jest.fn(),
    };
}

describe('seller-request-view', () => {
    test('renderiza el formulario, permite añadir/quitar redes sociales y envía los datos al VM', () => {
        const root = document.createElement('div');
        const vm = createMockVm();
        const dispose = renderSellerRequest(root, vm);

        const nameInput = root.querySelector('#seller-request-name');
        expect(nameInput.readOnly).toBe(true);
        expect(nameInput.value).toBe('Camila');
        expect(root.textContent).toContain('Account: camila@qatu.bo');

        const titleInput = root.querySelector('#seller-request-title');
        const phoneInput = root.querySelector('#seller-request-phone');
        const descInput = root.querySelector('#seller-request-description');

        titleInput.value = 'Arte Andino';
        titleInput.dispatchEvent(new Event('input'));
        phoneInput.value = '+591 70001234';
        phoneInput.dispatchEvent(new Event('input'));
        descInput.value = 'Tejidos artesanales hechos a mano en Bolivia.';
        descInput.dispatchEvent(new Event('input'));

        expect(root.querySelector('.seller-request__counter').textContent).toBe('45 / 500');
        expect(vm.clearFieldError).toHaveBeenCalled();

        // Add a second social row and change its network via combobox
        root.querySelector('.seller-request__social-add').click();
        expect(root.querySelectorAll('.seller-request__social-item')).toHaveLength(2);

        const secondItem = root.querySelectorAll('.seller-request__social-item')[1];
        secondItem.querySelector('.social-combo__trigger').click();
        secondItem.querySelectorAll('.social-combo__option')[3].click(); // Facebook

        const firstSocialUrl = root.querySelector('#seller-request-social-0');
        firstSocialUrl.value = 'https://instagram.com/arteandino';
        firstSocialUrl.dispatchEvent(new Event('input'));

        const secondSocialUrl = root.querySelector('#seller-request-social-1');
        secondSocialUrl.value = 'https://facebook.com/arteandino';
        secondSocialUrl.dispatchEvent(new Event('input'));

        root.querySelector('form').dispatchEvent(new Event('submit', { cancelable: true }));

        expect(vm.submit).toHaveBeenCalledWith({
            title: 'Arte Andino',
            phoneNumber: '+591 70001234',
            socialNetworks: [
                { name: 'Instagram', url: 'https://instagram.com/arteandino' },
                { name: 'Facebook', url: 'https://facebook.com/arteandino' },
            ],
            description: 'Tejidos artesanales hechos a mano en Bolivia.',
        });

        // Remove second social row
        root.querySelectorAll('.seller-request__social-remove')[1].click();
        expect(root.querySelectorAll('.seller-request__social-item')).toHaveLength(1);

        dispose();
        expect(vm.dispose).toHaveBeenCalled();
    });

    test('muestra errores de campos, conflictos, estado enviando y modal de confirmación', () => {
        const root = document.createElement('div');
        const vm = createMockVm();
        const navigate = jest.fn();
        const dispose = renderSellerRequest(root, vm, { navigate });

        // Error state with conflict alert
        vm.state.set({
            ...vm.state.value,
            status: SELLER_REQUEST_VM_STATUS.ERROR,
            phoneError: 'Phone number is required.',
            fieldError: 'Description is required.',
            submitError: 'You already have a pending seller request.',
            isConflict: true,
        });

        const alerts = Array.from(root.querySelectorAll('[role="alert"]')).map((el) => el.textContent);
        expect(alerts).toContain('Phone number is required.');
        expect(alerts).toContain('Description is required.');
        expect(root.querySelector('.seller-request__alert--conflict').textContent).toBe(
            'You already have a pending seller request.',
        );

        // Submitting state disables button
        vm.state.set({
            ...vm.state.value,
            status: SELLER_REQUEST_VM_STATUS.SUBMITTING,
            phoneError: null,
            fieldError: null,
            submitError: null,
            isConflict: false,
        });
        const submitBtn = root.querySelector('.seller-request__submit');
        expect(submitBtn.disabled).toBe(true);
        expect(submitBtn.textContent).toBe('Sending...');

        // Success state renders confirmation + modal and navigates on OK
        vm.state.set({
            ...vm.state.value,
            status: SELLER_REQUEST_VM_STATUS.SUCCESS,
            submittedRequest: {
                title: 'Arte Andino',
                phoneNumber: '+591 70001234',
                socialNetworks: [{ name: 'Instagram', url: 'https://instagram.com/arteandino' }],
                description: 'Tejidos artesanales hechos a mano en Bolivia.',
            },
        });

        expect(root.querySelector('.seller-request__confirm-title').textContent).toBe('Application submitted');
        expect(root.querySelector('.seller-request__confirm-summary').textContent).toContain('Arte Andino');

        const modalOk = root.querySelector('.seller-request__modal-ok');
        expect(modalOk).not.toBeNull();
        modalOk.click();
        expect(navigate).toHaveBeenCalledWith('/profile');
        expect(root.querySelector('.seller-request__modal')).toBeNull();

        dispose();
    });
});
