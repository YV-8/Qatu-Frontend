import { http } from '../../../src/core/http-client.js';
import { setSession, clearSession } from '../../../src/viewmodels/session-store.js';
import { USER_ROLES } from '../../../src/config/roles.js';
import { resetSellerRequestCache, SELLER_REQUEST_STATUS } from '../../../src/models/seller-request-model.js';
import { createProfileVm } from '../../../src/viewmodels/profile-vm.js';
import {
    createSellerRequestVm,
    SELLER_REQUEST_VM_STATUS,
    validateTitle,
    validatePhoneNumber,
    validateUrl,
    validateSellerRequestDescription,
} from '../../../src/viewmodels/seller-request-vm.js';

describe('seller-request-vm (FE-US-08)', () => {
    const originalPost = http.post;
    const originalGet = http.get;

    afterEach(() => {
        http.post = originalPost;
        http.get = originalGet;
        resetSellerRequestCache();
        clearSession();
    });

    test('valida descripción, teléfono y URLs antes de enviar', async () => {
        let postCalls = 0;
        http.post = async () => {
            postCalls += 1;
            return {};
        };

        setSession({
            token: 'buyer-jwt',
            user: { id: 10, externalId: 'ext-10', name: 'Camila', email: 'camila@qatu.bo', role: USER_ROLES.BUYER },
        });

        const vm = createSellerRequestVm();
        expect(vm.state.value.applicantName).toBe('Camila');

        const invalidOk = await vm.submit({
            title: '',
            phoneNumber: '',
            socialNetworks: [
                { name: 'Instagram', url: '' },
                { name: 'Facebook', url: 'example.com' },
                { name: 'TikTok', url: 'ftp://bad.com' },
            ],
            description: '   ',
        });
        expect(invalidOk).toBe(false);
        expect(vm.state.value.status).toBe(SELLER_REQUEST_VM_STATUS.ERROR);
        expect(vm.state.value.titleError).toBeNull();
        expect(vm.state.value.phoneError).toBeTruthy();
        expect(vm.state.value.socialErrors[0]).toBeNull();
        expect(vm.state.value.socialErrors[1]).toMatch(/http:\/\/ or https:\/\//i);
        expect(vm.state.value.socialErrors[2]).toMatch(/http:\/\/ or https:\/\//i);
        expect(vm.state.value.fieldError).toBeTruthy();
        expect(postCalls).toBe(0);

        const shortOk = await vm.submit({
            title: 'Ab',
            phoneNumber: '+591 70000000',
            socialNetworks: [
                { name: 'Instagram', url: 'https://instagram.com/camila' },
                { name: 'Facebook', url: '' },
                { name: 'X', url: 'http://x.com/camila' },
            ],
            description: 'Too short',
        });
        expect(shortOk).toBe(false);
        expect(vm.state.value.titleError).toBeTruthy();
        expect(vm.state.value.phoneError).toBeNull();
        expect(vm.state.value.socialErrors).toEqual([null, null, null]);
        expect(vm.state.value.fieldError).toBeTruthy();
        expect(postCalls).toBe(0);

        vm.dispose();
    });

    test('rechaza redes duplicadas, red no permitida y límites de longitud', async () => {
        expect(validateTitle('x'.repeat(101))).toMatch(/100 characters/);
        expect(validatePhoneNumber('1'.repeat(31))).toMatch(/30 characters/);
        expect(validateSellerRequestDescription('a'.repeat(501))).toMatch(/500 characters/);
        expect(validateUrl('https://localhost')).toMatch(/valid URL domain/i);

        let calls = 0;
        const vm = createSellerRequestVm({
            requestModel: {
                submit: async () => {
                    calls += 1;
                    return {};
                },
            },
        });

        const ok = await vm.submit({
            title: 'Tienda Valida',
            phoneNumber: '+591 70000000',
            socialNetworks: [
                { name: 'Instagram', url: 'https://instagram.com/tienda' },
                { name: 'Instagram', url: 'https://instagram.com/tienda2' },
                { name: 'LinkedIn', url: 'https://linkedin.com/in/tienda' },
            ],
            description: 'Valid description with more than ten characters.',
        });

        expect(ok).toBe(false);
        expect(calls).toBe(0);
        expect(vm.state.value.socialErrors[0]).toBeNull();
        expect(vm.state.value.socialErrors[1]).toMatch(/only add Instagram once/i);
        expect(vm.state.value.socialErrors[2]).toMatch(/Instagram, TikTok, X, or Facebook/);

        vm.clearFieldError();
        expect(vm.state.value.status).toBe(SELLER_REQUEST_VM_STATUS.IDLE);
        expect(vm.state.value.socialErrors).toEqual([]);
        vm.dispose();
    });

    test('si el título va vacío usa el nombre del usuario, valida URLs http(s) y muestra Send en perfil', async () => {
        const sentBodies = [];

        http.post = async (path, body) => {
            sentBodies.push({ path, body });
            return {
                id: 77,
                title: body.title,
                phoneNumber: body.phoneNumber,
                socialNetworks: body.socialNetworks,
                description: body.description,
                status: 'PENDING',
                dateRequest: '2026-11-18T19:00:00Z',
            };
        };
        http.get = async (path) => {
            if (path === '/seller-requests/mine') {
                return {
                    id: 77,
                    phoneNumber: '+591 71111111',
                    socialNetworks: [{ name: 'Instagram', url: 'https://instagram.com/mateo' }],
                    description: 'Textiles andean craft',
                    status: 'PENDING',
                };
            }
            return [];
        };

        setSession({
            token: 'buyer-jwt',
            user: { id: 11, externalId: 'ext-11', name: 'Mateo', email: 'mateo@qatu.bo', role: USER_ROLES.BUYER },
        });

        const requestVm = createSellerRequestVm();
        const ok = await requestVm.submit({
            title: '   ',
            phoneNumber: '+591 71111111',
            socialNetworks: [{ name: 'Instagram', url: '' }],
            description: 'I craft and sell handmade Andean textiles.',
        });

        expect(ok).toBe(true);
        expect(sentBodies).toEqual([{
            path: '/seller-requests',
            body: {
                title: 'Mateo',
                phoneNumber: '+591 71111111',
                description: 'I craft and sell handmade Andean textiles.',
                socialNetworks: [],
            },
        }]);
        expect(requestVm.state.value.status).toBe(SELLER_REQUEST_VM_STATUS.SUCCESS);
        expect(requestVm.state.value.submittedRequest.status).toBe(SELLER_REQUEST_STATUS.SENT);

        const profileVm = createProfileVm();
        await profileVm.loadSellerStatus();
        expect(profileVm.state.value.user.isActive).toBe(true);
        expect(profileVm.state.value.user.activeLabel).toBe('Active');
        expect(profileVm.state.value.isBuyer).toBe(true);
        expect(profileVm.state.value.hasSentRequest).toBe(true);
        expect(profileVm.state.value.sellerRequest.status).toBe(SELLER_REQUEST_STATUS.SENT);

        requestVm.dispose();
        profileVm.dispose();
    });

    test('muestra mensajes específicos ante conflictos 409', async () => {
        let nextConflict = { code: 'SELLER_REQUEST_ALREADY_PENDING', message: 'Pending request exists' };

        http.post = async () => {
            const err = new Error('HTTP 409');
            err.status = 409;
            err.code = nextConflict.code;
            err.data = { error: nextConflict };
            throw err;
        };

        setSession({
            token: 'buyer-jwt',
            user: { id: 12, externalId: 'ext-12', name: 'Valeria', role: USER_ROLES.BUYER },
        });

        const vm = createSellerRequestVm();

        const firstTry = await vm.submit({
            title: 'Cerámica Valeria',
            phoneNumber: '+591 72222222',
            socialNetworks: [{ name: 'Instagram', url: 'https://instagram.com/valeria' }],
            description: 'Handmade ceramic mugs and artisan tableware.',
        });
        expect(firstTry).toBe(false);
        expect(vm.state.value.status).toBe(SELLER_REQUEST_VM_STATUS.ERROR);
        expect(vm.state.value.isConflict).toBe(true);
        expect(vm.state.value.submitError).toMatch(/pending seller request/i);

        nextConflict = { code: 'USER_ALREADY_SELLER', message: 'User is already seller' };
        const secondTry = await vm.submit({
            title: 'Cerámica Valeria',
            phoneNumber: '+591 72222222',
            socialNetworks: [],
            description: 'Handmade ceramic mugs and artisan tableware.',
        });
        expect(secondTry).toBe(false);
        expect(vm.state.value.isConflict).toBe(true);
        expect(vm.state.value.submitError).toMatch(/already has seller permissions/i);

        vm.dispose();
    });
});

