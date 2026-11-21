import './seller-request-view.css';
import {
    SELLER_REQUEST_VM_STATUS,
    DESCRIPTION_MAX_LENGTH,
    PHONE_MAX_LENGTH,
    URL_FIELD_COUNT,
} from '../../viewmodels/seller-request-vm.js';
import { SOCIAL_NETWORKS, getSocialNetworkMeta } from '../../config/social-networks.js';

function addSummaryItem(summary, labelText, valueText) {
    if (!valueText) return;
    const label = document.createElement('span');
    label.className = 'seller-request__confirm-label';
    label.textContent = labelText;
    const value = document.createElement('p');
    value.className = 'seller-request__confirm-value';
    value.textContent = valueText;
    summary.append(label, value);
}

function createNetworkComboBox({ value, onChange }) {
    const wrapper = document.createElement('div');
    wrapper.className = 'social-combo';

    let currentName = value || SOCIAL_NETWORKS[0].name;
    let isOpen = false;

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'social-combo__trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');

    const menu = document.createElement('ul');
    menu.className = 'social-combo__menu';
    menu.setAttribute('role', 'listbox');
    menu.hidden = true;

    function renderTrigger() {
        const meta = getSocialNetworkMeta(currentName);
        trigger.innerHTML = `
            <span class="social-combo__icon" style="color: ${meta.color}">${meta.svg}</span>
            <span class="social-combo__text">${meta.label}</span>
            <svg class="social-combo__chevron" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
        `;
    }

    function setOpen(nextOpen) {
        isOpen = nextOpen;
        menu.hidden = !isOpen;
        trigger.setAttribute('aria-expanded', String(isOpen));
        wrapper.classList.toggle('social-combo--open', isOpen);
    }

    SOCIAL_NETWORKS.forEach((network) => {
        const option = document.createElement('li');
        option.className = 'social-combo__option';
        option.setAttribute('role', 'option');
        option.setAttribute('aria-selected', String(network.name === currentName));
        option.innerHTML = `
            <span class="social-combo__icon" style="color: ${network.color}">${network.svg}</span>
            <span class="social-combo__text">${network.label}</span>
        `;
        option.addEventListener('click', (event) => {
            event.stopPropagation();
            currentName = network.name;
            renderTrigger();
            menu.querySelectorAll('.social-combo__option').forEach((el, idx) => {
                el.setAttribute('aria-selected', String(SOCIAL_NETWORKS[idx].name === currentName));
            });
            setOpen(false);
            onChange?.(currentName);
        });
        menu.append(option);
    });

    trigger.addEventListener('click', (event) => {
        event.stopPropagation();
        setOpen(!isOpen);
    });

    const handleDocClick = (event) => {
        if (!wrapper.contains(event.target)) {
            setOpen(false);
        }
    };
    document.addEventListener('click', handleDocClick);

    renderTrigger();
    wrapper.append(trigger, menu);

    return {
        element: wrapper,
        cleanup: () => document.removeEventListener('click', handleDocClick),
    };
}

export function renderSellerRequest(root, vm, { navigate } = {}) {
    const page = document.createElement('main');
    page.className = 'seller-request';
    page.innerHTML = `
      <a href="/profile" class="seller-request__back">← Back to profile</a>
      <header class="seller-request__header">
        <p class="seller-request__eyebrow">Seller application</p>
        <h1>Apply to be a seller</h1>
        <p class="seller-request__intro">Tell us about the products you want to sell on Qatu.</p>
      </header>
      <section class="seller-request__card" aria-live="polite" data-card></section>
    `;
    root.replaceChildren(page);

    const card = page.querySelector('[data-card]');
    let draftDescription = '';
    let draftTitle = '';
    let draftPhoneNumber = '';
    let draftSocials = [{ name: SOCIAL_NETWORKS[0].name, url: '' }];
    let activeModal = null;
    let modalDismissed = false;
    let comboCleanups = [];

    function clearComboCleanups() {
        comboCleanups.forEach((fn) => fn());
        comboCleanups = [];
    }

    function closeModal({ redirect = false } = {}) {
        if (activeModal) {
            activeModal.remove();
            activeModal = null;
        }
        if (redirect) {
            navigate?.('/profile');
        }
    }

    function openSentModal() {
        if (modalDismissed || activeModal) return;

        const backdrop = document.createElement('div');
        backdrop.className = 'seller-request__modal-backdrop';

        const dialog = document.createElement('div');
        dialog.className = 'seller-request__modal';
        dialog.setAttribute('role', 'dialog');
        dialog.setAttribute('aria-modal', 'true');
        dialog.setAttribute('aria-labelledby', 'seller-request-modal-title');

        const badge = document.createElement('span');
        badge.className = 'seller-request__sent-pill';
        badge.textContent = 'Sent';

        const title = document.createElement('h2');
        title.id = 'seller-request-modal-title';
        title.className = 'seller-request__modal-title';
        title.textContent = 'Application sent';

        const message = document.createElement('p');
        message.className = 'seller-request__modal-message';
        message.textContent = 'Your seller request was sent successfully and will be answered according to the order in the list.';

        const okButton = document.createElement('button');
        okButton.type = 'button';
        okButton.className = 'seller-request__modal-ok';
        okButton.textContent = 'OK';
        okButton.addEventListener('click', () => {
            modalDismissed = true;
            closeModal({ redirect: true });
        });

        dialog.append(badge, title, message, okButton);
        backdrop.append(dialog);
        page.append(backdrop);
        activeModal = backdrop;
        okButton.focus?.();
    }

    function renderConfirmation(state) {
        clearComboCleanups();
        const box = document.createElement('div');
        box.className = 'seller-request__confirmation';

        const statusRow = document.createElement('div');
        statusRow.className = 'seller-request__status-row';

        const title = document.createElement('h2');
        title.className = 'seller-request__confirm-title';
        title.textContent = 'Application submitted';

        const sentPill = document.createElement('span');
        sentPill.className = 'seller-request__sent-pill';
        sentPill.textContent = 'Sent';

        statusRow.append(title, sentPill);

        const queueNote = document.createElement('p');
        queueNote.className = 'seller-request__queue-note';
        queueNote.textContent = 'Your request has been sent and will be answered according to the order in the list.';

        const submittedSocials = state.submittedRequest?.socialNetworks?.length
            ? state.submittedRequest.socialNetworks
            : draftSocials.filter((item) => item.url.trim());

        const summary = document.createElement('div');
        summary.className = 'seller-request__confirm-summary';
        addSummaryItem(summary, 'Applicant', state.applicantName);
        addSummaryItem(summary, 'Title', state.submittedRequest?.title || draftTitle.trim() || state.applicantName);
        addSummaryItem(summary, 'Phone number', state.submittedRequest?.phoneNumber || draftPhoneNumber.trim());
        if (submittedSocials.length) {
            addSummaryItem(
                summary,
                'Social networks',
                submittedSocials.map((item) => `${item.name}: ${item.url}`).join('\n'),
            );
        }
        addSummaryItem(summary, 'Description', state.submittedRequest?.description || draftDescription.trim());

        const actions = document.createElement('div');
        actions.className = 'seller-request__actions';

        const catalogLink = document.createElement('a');
        catalogLink.href = '/';
        catalogLink.className = 'seller-request__cancel';
        catalogLink.textContent = 'Explore catalog';

        const profileLink = document.createElement('a');
        profileLink.href = '/profile';
        profileLink.className = 'seller-request__primary-link';
        profileLink.textContent = 'Back to profile';

        actions.append(catalogLink, profileLink);
        box.append(statusRow, queueNote, summary, actions);
        card.replaceChildren(box);
    }

    function renderForm(state) {
        clearComboCleanups();

        const form = document.createElement('form');
        form.className = 'seller-request__form';
        form.noValidate = true;

        // Name (solo lectura)
        const nameGroup = document.createElement('div');
        nameGroup.className = 'seller-request__group';

        const nameLabel = document.createElement('label');
        nameLabel.className = 'seller-request__label';
        nameLabel.htmlFor = 'seller-request-name';
        nameLabel.textContent = 'Name';

        const nameInput = document.createElement('input');
        nameInput.id = 'seller-request-name';
        nameInput.type = 'text';
        nameInput.className = 'seller-request__input';
        nameInput.readOnly = true;
        nameInput.value = state.applicantName;

        nameGroup.append(nameLabel, nameInput);
        if (state.applicantEmail) {
            const emailHint = document.createElement('span');
            emailHint.className = 'seller-request__subhint';
            emailHint.textContent = `Account: ${state.applicantEmail}`;
            nameGroup.append(emailHint);
        }

        // Title (optional; defaults to user's name with explicit notice)
        const titleGroup = document.createElement('div');
        titleGroup.className = 'seller-request__group';
        const titleLabel = document.createElement('label');
        titleLabel.className = 'seller-request__label';
        titleLabel.htmlFor = 'seller-request-title';
        titleLabel.textContent = 'Store title (optional)';
        const titleInput = document.createElement('input');
        titleInput.id = 'seller-request-title';
        titleInput.name = 'title';
        titleInput.type = 'text';
        titleInput.className = 'seller-request__input';
        titleInput.placeholder = `Leave blank to use "${state.applicantName}"`;
        titleInput.required = false;
        titleInput.value = draftTitle;
        titleInput.setAttribute('aria-invalid', String(Boolean(state.titleError)));

        const titleNotice = document.createElement('span');
        titleNotice.className = 'seller-request__subhint';
        const syncTitleNotice = () => {
            titleNotice.textContent = titleInput.value.trim()
                ? 'This title will be used for your seller application.'
                : `Notice: if left blank, your user name ("${state.applicantName}") will be used as your store title.`;
        };
        syncTitleNotice();

        titleInput.addEventListener('input', () => {
            draftTitle = titleInput.value;
            syncTitleNotice();
            vm.clearFieldError();
        });
        titleGroup.append(titleLabel, titleInput, titleNotice);
        if (state.titleError) {
            const titleErr = document.createElement('p');
            titleErr.className = 'seller-request__field-error';
            titleErr.setAttribute('role', 'alert');
            titleErr.textContent = state.titleError;
            titleGroup.append(titleErr);
        }

        // Phone number (obligatorio)
        const phoneGroup = document.createElement('div');
        phoneGroup.className = 'seller-request__group';
        const phoneLabel = document.createElement('label');
        phoneLabel.className = 'seller-request__label';
        phoneLabel.htmlFor = 'seller-request-phone';
        phoneLabel.textContent = 'Phone number *';

        const phoneInput = document.createElement('input');
        phoneInput.id = 'seller-request-phone';
        phoneInput.name = 'phoneNumber';
        phoneInput.type = 'tel';
        phoneInput.maxLength = PHONE_MAX_LENGTH;
        phoneInput.className = 'seller-request__input';
        phoneInput.placeholder = '+591 70000000';
        phoneInput.required = true;
        phoneInput.value = draftPhoneNumber;
        phoneInput.setAttribute('aria-invalid', String(Boolean(state.phoneError)));

        phoneInput.addEventListener('input', () => {
            draftPhoneNumber = phoneInput.value;
            vm.clearFieldError();
        });

        phoneGroup.append(phoneLabel, phoneInput);
        if (state.phoneError) {
            const phoneErr = document.createElement('p');
            phoneErr.className = 'seller-request__field-error';
            phoneErr.setAttribute('role', 'alert');
            phoneErr.textContent = state.phoneError;
            phoneGroup.append(phoneErr);
        }

        // Social Networks with Logo ComboBox (opcionales)
        const socialGroup = document.createElement('div');
        socialGroup.className = 'seller-request__group seller-request__group--socials';

        const socialHeader = document.createElement('div');
        socialHeader.className = 'seller-request__label-row';

        const socialLabel = document.createElement('label');
        socialLabel.className = 'seller-request__label';
        socialLabel.textContent = 'Social networks (optional)';

        socialHeader.append(socialLabel);
        socialGroup.append(socialHeader);

        const socialList = document.createElement('div');
        socialList.className = 'seller-request__social-list';

        function renderSocialRows() {
            clearComboCleanups();
            socialList.replaceChildren();

            draftSocials.forEach((entry, index) => {
                const rowWrap = document.createElement('div');
                rowWrap.className = 'seller-request__social-item';

                const row = document.createElement('div');
                row.className = 'seller-request__social-row';

                const meta = getSocialNetworkMeta(entry.name);

                const urlInput = document.createElement('input');
                urlInput.id = `seller-request-social-${index}`;
                urlInput.name = `social-url-${index + 1}`;
                urlInput.type = 'url';
                urlInput.className = 'seller-request__input';
                urlInput.placeholder = meta.placeholder;
                urlInput.value = entry.url;

                const fieldErr = state.socialErrors?.[index] ?? null;
                urlInput.setAttribute('aria-invalid', String(Boolean(fieldErr)));

                const combo = createNetworkComboBox({
                    value: entry.name,
                    onChange: (nextName) => {
                        draftSocials[index].name = nextName;
                        urlInput.placeholder = getSocialNetworkMeta(nextName).placeholder;
                        vm.clearFieldError();
                    },
                });
                comboCleanups.push(combo.cleanup);

                urlInput.addEventListener('input', () => {
                    draftSocials[index].url = urlInput.value;
                    vm.clearFieldError();
                });

                row.append(combo.element, urlInput);

                if (draftSocials.length > 1) {
                    const removeBtn = document.createElement('button');
                    removeBtn.type = 'button';
                    removeBtn.className = 'seller-request__social-remove';
                    removeBtn.setAttribute('aria-label', `Remove ${entry.name}`);
                    removeBtn.textContent = '×';
                    removeBtn.addEventListener('click', () => {
                        draftSocials.splice(index, 1);
                        vm.clearFieldError();
                        renderSocialRows();
                    });
                    row.append(removeBtn);
                }

                rowWrap.append(row);

                if (fieldErr) {
                    const errEl = document.createElement('p');
                    errEl.className = 'seller-request__field-error';
                    errEl.setAttribute('role', 'alert');
                    errEl.textContent = fieldErr;
                    rowWrap.append(errEl);
                }

                socialList.append(rowWrap);
            });

            if (draftSocials.length < URL_FIELD_COUNT) {
                const addBtn = document.createElement('button');
                addBtn.type = 'button';
                addBtn.className = 'seller-request__social-add';
                addBtn.textContent = '+ Add social network';
                addBtn.addEventListener('click', () => {
                    const used = new Set(draftSocials.map((item) => item.name));
                    const nextNetwork = SOCIAL_NETWORKS.find((item) => !used.has(item.name)) ?? SOCIAL_NETWORKS[0];
                    draftSocials.push({ name: nextNetwork.name, url: '' });
                    renderSocialRows();
                });
                socialList.append(addBtn);
            }
        }

        renderSocialRows();
        socialGroup.append(socialList);

        const socialHint = document.createElement('span');
        socialHint.className = 'seller-request__subhint';
        const urlExample = document.createElement('span');
        urlExample.className = 'seller-request__url-example';
        urlExample.textContent = 'https://instagram.com/yourstore';
        socialHint.append('Optional. Select Instagram, TikTok, X, or Facebook and enter a valid URL (e.g. ', urlExample, ').');
        socialGroup.append(socialHint);

        // Description (obligatorio)
        const descGroup = document.createElement('div');
        descGroup.className = 'seller-request__group';

        const labelRow = document.createElement('div');
        labelRow.className = 'seller-request__label-row';

        const descLabel = document.createElement('label');
        descLabel.className = 'seller-request__label';
        descLabel.htmlFor = 'seller-request-description';
        descLabel.textContent = 'Description *';

        const counter = document.createElement('span');
        counter.className = 'seller-request__counter';
        counter.textContent = `${draftDescription.length} / ${DESCRIPTION_MAX_LENGTH}`;

        labelRow.append(descLabel, counter);

        const textarea = document.createElement('textarea');
        textarea.id = 'seller-request-description';
        textarea.name = 'description';
        textarea.className = 'seller-request__textarea';
        textarea.maxLength = DESCRIPTION_MAX_LENGTH;
        textarea.required = true;
        textarea.placeholder = 'Describe the products you want to sell, materials, or store experience...';
        textarea.value = draftDescription;
        textarea.setAttribute('aria-invalid', String(Boolean(state.fieldError)));

        textarea.addEventListener('input', () => {
            draftDescription = textarea.value;
            counter.textContent = `${draftDescription.length} / ${DESCRIPTION_MAX_LENGTH}`;
            vm.clearFieldError();
        });

        descGroup.append(labelRow, textarea);

        if (state.fieldError) {
            const fieldError = document.createElement('p');
            fieldError.className = 'seller-request__field-error';
            fieldError.setAttribute('role', 'alert');
            fieldError.textContent = state.fieldError;
            descGroup.append(fieldError);
        }

        const queueNote = document.createElement('p');
        queueNote.className = 'seller-request__queue-note';
        queueNote.textContent = 'Your request will be reviewed and answered according to the order in the list.';

        form.append(nameGroup, titleGroup, phoneGroup, socialGroup, descGroup, queueNote);

        if (state.submitError) {
            const alert = document.createElement('p');
            alert.className = state.isConflict
                ? 'seller-request__alert seller-request__alert--conflict'
                : 'seller-request__alert';
            alert.setAttribute('role', 'alert');
            alert.textContent = state.submitError;
            form.append(alert);
        }

        const actions = document.createElement('div');
        actions.className = 'seller-request__actions';

        const cancel = document.createElement('a');
        cancel.href = '/profile';
        cancel.className = 'seller-request__cancel';
        cancel.textContent = 'Cancel';

        const submit = document.createElement('button');
        submit.type = 'submit';
        submit.className = 'seller-request__submit';
        const busy = state.status === SELLER_REQUEST_VM_STATUS.SUBMITTING;
        submit.disabled = busy;
        submit.textContent = busy ? 'Sending...' : 'Send';

        actions.append(cancel, submit);
        form.append(actions);

        form.addEventListener('submit', (event) => {
            event.preventDefault();
            draftTitle = titleInput.value;
            draftPhoneNumber = phoneInput.value;
            draftDescription = textarea.value;
            vm.submit({
                title: draftTitle,
                phoneNumber: draftPhoneNumber,
                socialNetworks: draftSocials.map((item) => ({ ...item })),
                description: draftDescription,
            });
        });

        card.replaceChildren(form);
    }

    function render(state) {
        if (state.status === SELLER_REQUEST_VM_STATUS.SUCCESS) {
            renderConfirmation(state);
            openSentModal();
        } else {
            renderForm(state);
        }
    }

    render(vm.state.value);
    const unsubscribe = vm.state.subscribe(render);

    return () => {
        clearComboCleanups();
        closeModal();
        unsubscribe();
        vm.dispose?.();
    };
}
