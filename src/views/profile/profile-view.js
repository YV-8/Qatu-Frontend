import './profile-view.css';
import { SELLER_REQUEST_STATUS } from '../../models/seller-request-model.js';

function getInitials(name) {
    const parts = String(name ?? '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'U';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function createField(labelText, valueText, { mono = false } = {}) {
    const field = document.createElement('div');
    field.className = 'profile__field';

    const label = document.createElement('span');
    label.className = 'profile__field-label';
    label.textContent = labelText;

    const value = document.createElement('span');
    value.className = mono ? 'profile__field-value profile__field-value--mono' : 'profile__field-value';
    value.textContent = valueText || '—';

    field.append(label, value);
    return field;
}

export function renderProfile(root, vm, { navigate, onLogout } = {}) {
    const page = document.createElement('main');
    page.className = 'profile';
    page.innerHTML = `
      <header class="profile__header">
        <p class="profile__eyebrow">Account</p>
        <h1>Profile</h1>
        <p class="profile__intro">Your personal account information and seller application status.</p>
      </header>
      <section class="profile__card" aria-live="polite" data-card></section>
    `;
    root.replaceChildren(page);

    const card = page.querySelector('[data-card]');

    function render(state) {
        card.replaceChildren();
        const user = state.user;
        if (!user) return;

        const identity = document.createElement('div');
        identity.className = 'profile__identity';

        const identityMain = document.createElement('div');
        identityMain.className = 'profile__identity-main';

        const monogram = document.createElement('div');
        monogram.className = 'profile__monogram';
        monogram.setAttribute('aria-hidden', 'true');
        monogram.textContent = getInitials(user.name);

        const meta = document.createElement('div');
        meta.className = 'profile__identity-meta';

        const nameEl = document.createElement('h2');
        nameEl.className = 'profile__name';
        nameEl.textContent = user.name;

        const roleTag = document.createElement('span');
        roleTag.className = 'profile__role-tag';
        roleTag.textContent = user.roleLabel;

        meta.append(nameEl, roleTag);
        identityMain.append(monogram, meta);

        const ctaArea = document.createElement('div');
        ctaArea.className = 'profile__cta-area';

        if (state.isBuyer) {
            if (state.hasSentRequest) {
                const sentBadge = document.createElement('span');
                sentBadge.className = 'profile__status-pill profile__status-pill--sent';
                sentBadge.textContent = 'Send';
                ctaArea.append(sentBadge);
            } else {
                if (state.sellerRequest?.status === SELLER_REQUEST_STATUS.DENIED) {
                    const deniedBadge = document.createElement('span');
                    deniedBadge.className = 'profile__status-pill profile__status-pill--denied';
                    deniedBadge.textContent = 'Denied';
                    ctaArea.append(deniedBadge);
                }
                const beSellerLink = document.createElement('a');
                beSellerLink.className = 'profile__seller-btn';
                beSellerLink.href = '/seller-request';
                beSellerLink.textContent = 'To be seller';
                ctaArea.append(beSellerLink);
            }
        } else if (state.isSeller) {
            const productsLink = document.createElement('a');
            productsLink.className = 'profile__workspace-btn';
            productsLink.href = '/seller/products';
            productsLink.textContent = 'My products';
            ctaArea.append(productsLink);
        } else if (state.isAdmin) {
            const adminLink = document.createElement('a');
            adminLink.className = 'profile__workspace-btn';
            adminLink.href = '/admin';
            adminLink.textContent = 'Administration';
            ctaArea.append(adminLink);
        }

        identity.append(identityMain, ctaArea);

        const activeField = createField('Is active', user.activeLabel);
        const activeValue = activeField.querySelector('.profile__field-value');
        if (activeValue) {
            activeValue.className = user.isActive
                ? 'profile__active-pill profile__active-pill--on'
                : 'profile__active-pill profile__active-pill--off';
        }

        const fields = document.createElement('div');
        fields.className = 'profile__fields';
        fields.append(
            createField('User name', user.name),
            createField('Email', user.email || 'Not provided'),
            createField('Role', user.roleLabel),
            activeField,
        );

        card.append(identity, fields);

        if (state.sellerRequest?.status === SELLER_REQUEST_STATUS.DENIED && state.sellerRequest.reviewNote) {
            const note = document.createElement('p');
            note.className = 'profile__review-note';
            note.textContent = `Review note: ${state.sellerRequest.reviewNote}`;
            card.append(note);
        }

        const footer = document.createElement('div');
        footer.className = 'profile__footer';

        const hint = document.createElement('p');
        hint.className = 'profile__hint';
        if (state.isBuyer && state.hasSentRequest) {
            hint.textContent = 'Your seller application has been sent and will be answered according to the order in the list.';
        } else if (state.isBuyer) {
            hint.textContent = 'Want to publish products on Qatu? Submit your application with "To be seller".';
        } else if (state.isSeller) {
            hint.textContent = 'Your account is active as a seller on Qatu.';
        } else {
            hint.textContent = 'Manage platform seller requests and users from Administration.';
        }

        const logoutBtn = document.createElement('button');
        logoutBtn.type = 'button';
        logoutBtn.className = 'profile__logout';
        logoutBtn.textContent = 'Log out';
        logoutBtn.addEventListener('click', () => {
            if (onLogout) onLogout();
            else navigate?.('/');
        });

        footer.append(hint, logoutBtn);
        card.append(footer);
    }

    render(vm.state.value);
    const unsubscribe = vm.state.subscribe(render);

    return () => {
        unsubscribe();
        vm.dispose?.();
    };
}

