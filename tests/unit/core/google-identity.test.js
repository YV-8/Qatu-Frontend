import { jest } from '@jest/globals';

describe('google-identity', () => {
    const originalClientId = process.env.VITE_GOOGLE_CLIENT_ID;

    afterEach(() => {
        process.env.VITE_GOOGLE_CLIENT_ID = originalClientId;
        delete window.google;
        jest.resetModules();
    });

    test('inicializa google.accounts.id una sola vez aunque se monte en login y signup', async () => {
        process.env.VITE_GOOGLE_CLIENT_ID = 'client-123.apps.googleusercontent.com';
        jest.resetModules();

        const { mountGoogleSignInButton, resetGoogleIdentityState } =
            await import('../../../src/core/google-identity.js');

        resetGoogleIdentityState();
        let initializeCalls = 0;
        let renderCalls = 0;
        let lastInitConfig = null;

        window.google = {
            accounts: {
                id: {
                    initialize(config) {
                        initializeCalls += 1;
                        lastInitConfig = config;
                    },
                    renderButton() {
                        renderCalls += 1;
                    },
                },
            },
        };

        const loginContainer = document.createElement('div');
        const signupContainer = document.createElement('div');
        const received = [];

        await mountGoogleSignInButton(loginContainer, (payload) => received.push({ view: 'login', ...payload }));
        await mountGoogleSignInButton(signupContainer, (payload) => received.push({ view: 'signup', ...payload }));

        expect(initializeCalls).toBe(1);
        expect(renderCalls).toBe(2);

        lastInitConfig.callback({ credential: 'id-token-xyz' });
        expect(received).toHaveLength(1);
        expect(received[0].view).toBe('signup');
        expect(received[0].token).toBe('id-token-xyz');
        expect(received[0].nonce.length).toBeGreaterThan(0);
    });

    test('cuando no hay VITE_GOOGLE_CLIENT_ID se usa el fallback OAuth de Supabase sin inicializar GIS', async () => {
        process.env.VITE_GOOGLE_CLIENT_ID = '';
        jest.resetModules();

        const { mountGoogleSignInButton, bindGoogleAuth } =
            await import('../../../src/core/google-identity.js');

        const mounted = await mountGoogleSignInButton(document.createElement('div'), () => {});
        expect(mounted).toBe(false);

        const view = document.createElement('div');
        view.setAuthState = () => {};
        let oauthCalls = 0;
        const authVm = {
            state: { value: { status: 'idle', error: null } },
            signInWithGoogle: async () => {
                oauthCalls += 1;
            },
        };

        bindGoogleAuth({ view, authVm, onSuccess: () => {} });
        view.dispatchEvent(new CustomEvent('google-submit'));
        expect(oauthCalls).toBe(1);
    });
});

