const TOAST_CONTAINER_ID = 'qatu-toast-container';

function getContainer() {
    let container = document.getElementById(TOAST_CONTAINER_ID);
    if (!container) {
        container = document.createElement('div');
        container.id = TOAST_CONTAINER_ID;
        container.className = 'toast-container';
        container.setAttribute('aria-live', 'polite');
        container.setAttribute('aria-atomic', 'true');
        document.body.appendChild(container);
    }
    return container;
}

/**
 * Displays a notification box anchored on the bottom-left of the viewport.
 */
export function showToast(message, { tone = 'success', duration = 3500 } = {}) {
    if (typeof document === 'undefined') return;
    const container = getContainer();
    const toast = document.createElement('div');
    toast.className = `toast toast--${tone}`;
    toast.setAttribute('role', 'status');

    const text = document.createElement('span');
    text.className = 'toast__message';
    text.textContent = message;

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'toast__close';
    close.setAttribute('aria-label', 'Close notification');
    close.textContent = '×';

    const dismiss = () => {
        toast.classList.add('toast--leaving');
        window.setTimeout(() => toast.remove(), 200);
    };

    close.addEventListener('click', dismiss);
    toast.append(text, close);
    container.appendChild(toast);

    if (duration > 0) {
        window.setTimeout(dismiss, duration);
    }
}

