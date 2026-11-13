import { Observable } from '../core/observable.js';
import { authModel } from '../models/auth-model.js';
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
            userStore.set(user);
            state.set({ status: AUTH_STATUS.SUCCESS, error: null });
            return true;
        } catch (error) {
            state.set({
                status: AUTH_STATUS.ERROR,
                error: error instanceof Error && error.message
                    ? error.message
                    : 'Authentication failed.',
            });
            return false;
        }
    }

    return {
        state,
        login: (credentials) => authenticate('login', credentials),
        register: (credentials) => authenticate('register', credentials),
    };
}
