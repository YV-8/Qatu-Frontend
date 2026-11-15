import { showToast } from '../../core/toast.js';

export function createAuthCallbackPage(authVm, navigate) {
    const view = document.createElement('p');
    view.textContent = 'Signing you in…';
    queueMicrotask(async () => {
        const returnTo = await authVm.completeOAuthCallback();
        if (returnTo) showToast('Successful login');
        navigate(returnTo ?? '/signup');//fault try again to register if no returnTo is provided
    });
    return view;
}