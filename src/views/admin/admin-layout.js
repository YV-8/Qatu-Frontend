import './admin.css';

// In-workspace navigation shared by the three admin screens (S2-S4).
export const ADMIN_TABS = Object.freeze([
    { id: 'dashboard', label: 'Dashboard', href: '/admin' },
    { id: 'requests', label: 'Seller requests', href: '/admin/seller-requests' },
    { id: 'users', label: 'Manage users', href: '/admin/users' },
]);

/**
 * Creates the shared admin page chrome: header (eyebrow, title, intro) and
 * the section tabs. The router intercepts the tab links like any anchor.
 *
 * @param {Object} options Page options.
 * @param {string} options.title Page <h1>.
 * @param {string} [options.intro] Supporting paragraph.
 * @param {string} [options.eyebrow] Small label above the title.
 * @param {string} options.activeTab Tab id marked as current.
 * @returns {{page: HTMLElement, body: HTMLElement}} Page root and content area.
 */
export function createAdminPage({ title, intro, eyebrow = 'Admin workspace', activeTab }) {
    const page = document.createElement('main');
    page.className = 'admin';

    const header = document.createElement('header');
    header.className = 'admin__header';

    const eyebrowEl = document.createElement('p');
    eyebrowEl.className = 'admin__eyebrow';
    eyebrowEl.textContent = eyebrow;

    const heading = document.createElement('h1');
    heading.textContent = title;

    header.append(eyebrowEl, heading);

    if (intro) {
        const introEl = document.createElement('p');
        introEl.className = 'admin__intro';
        introEl.textContent = intro;
        header.append(introEl);
    }

    const body = document.createElement('div');
    body.className = 'admin__body';
    body.setAttribute('aria-live', 'polite');

    page.append(header, body);
    return { page, body };
}

/** Creates a page-level error banner with an optional retry action. */
export function createErrorBanner(message, onRetry) {
    const banner = document.createElement('div');
    banner.className = 'admin__error';
    banner.setAttribute('role', 'alert');

    const text = document.createElement('span');
    text.textContent = message;
    banner.append(text);

    if (onRetry) {
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.textContent = 'Retry';
        retry.addEventListener('click', onRetry);
        banner.append(retry);
    }

    return banner;
}

/** Creates a page-level confirmation banner with an optional dismiss action. */
export function createSuccessBanner(message, onDismiss) {
    const banner = document.createElement('div');
    banner.className = 'admin__success';
    banner.setAttribute('role', 'status');

    const text = document.createElement('span');
    text.textContent = message;
    banner.append(text);

    if (onDismiss) {
        const close = document.createElement('button');
        close.type = 'button';
        close.textContent = 'Close';
        close.addEventListener('click', onDismiss);
        banner.append(close);
    }

    return banner;
}

/** Creates skeleton rows for list loading states. */
export function createSkeletonRows(count = 5) {
    const list = document.createElement('div');
    list.className = 'admin__skeleton-list';
    list.setAttribute('aria-hidden', 'true');
    for (let index = 0; index < count; index += 1) {
        const row = document.createElement('div');
        row.className = 'admin__skeleton-row';
        list.append(row);
    }
    return list;
}
