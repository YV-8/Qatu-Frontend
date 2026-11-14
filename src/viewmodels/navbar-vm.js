import { Observable } from '../core/observable.js';
import { session } from './session-store.js';

function toState(user) {
    return {
        isAuthenticated: Boolean(user),
        userName: user?.name ?? null,
        role: user?.role ?? null,
    };
}

export function createNavbarVm() {
    const state = new Observable(toState(session.user.value));
    const unsubscribe = session.user.subscribe((user) => state.set(toState(user)));

    return { state, dispose: unsubscribe };
}