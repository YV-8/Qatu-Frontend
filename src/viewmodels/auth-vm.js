import { Observable } from '../core/observable.js';
import { authModel } from '../models/auth-model.js';
import { consumeReturnTo } from '../core/return-to.js';
import { session } from './session-store.js';

export const AUTH_STATUS = Object.freeze({
    IDLE: 'idle',
    SUBMITTING: 'submitting',
    SUCCESS: 'success',
    ERROR: 'error',
});

export function createAuthVm({ model = authModel, userStore = session.user } = {}) {
    const state = new Observable({ status: AUTH_STATUS.IDLE, error: null });

    async function authenticate(action, credentials) {
        state.set({ status: AUTH_STATUS.SUBMITTING, error: null });
        try {
            const user = await model[action](credentials);
            if (!user) {
                throw new Error('Authentication failed.');
            }
            if (userStore.value !== user) userStore.set(user);
            state.set({ status: AUTH_STATUS.SUCCESS, error: null });
            return true;
        } catch (error) {
            fail(error, 'Authentication failed.');
            return false;
        }
    }

    function fail(error, fallback, source) {
        state.set({
            status: AUTH_STATUS.ERROR,
            error: error instanceof Error && error.message ? error.message : fallback,
            source,
        });
    }

    async function signInWithGoogle() {
        state.set({ status: AUTH_STATUS.SUBMITTING, error: null, source: 'google' });
        try {
            await model.signInWithGoogle();
        } catch (error) {
            fail(error, 'Could not start Google sign-in.', 'google');
        }
    }

    async function signInWithGoogleToken(token, nonce) {
        state.set({ status: AUTH_STATUS.SUBMITTING, error: null, source: 'google' });
        try {
            const user = await model.signInWithGoogleToken(token, nonce);
            if (!user) throw new Error('Google sign-in failed.');
            if (userStore.value !== user) userStore.set(user);
            state.set({ status: AUTH_STATUS.SUCCESS, error: null });
            return true;
        } catch (error) {
            fail(error, 'Google sign-in failed.', 'google');
            return false;
        }
    }

    async function completeOAuthCallback() {
        state.set({ status: AUTH_STATUS.SUBMITTING, error: null, source: 'google' });
        try {
            await model.completeOAuthCallback();
            state.set({ status: AUTH_STATUS.SUCCESS, error: null });
            return consumeReturnTo();
        } catch (error) {
            fail(error, 'Google sign-in failed.', 'google');
            return null;
        }
    }

    async function init() {
        model.onAuthChange((user) => {
            if (!user && userStore.value !== null) userStore.set(null);
        });
        await model.restoreSession();
    }

    function reset() {
        state.set({ status: AUTH_STATUS.IDLE, error: null });
    }

    return {
        state,
        login: (credentials) => authenticate('login', credentials),
        register: (credentials) => authenticate('register', credentials),
        signInWithGoogle,
        signInWithGoogleToken,
        completeOAuthCallback,
        init,
        reset,
    };
}
