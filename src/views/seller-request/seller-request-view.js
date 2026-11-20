import './seller-request-view.css';
import {
    SELLER_REQUEST_VM_STATUS,
    DESCRIPTION_MAX_LENGTH,
    URL_FIELD_COUNT,
} from '../../viewmodels/seller-request-vm.js';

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
    let draftUrls = Array(URL_FIELD_COUNT).fill('');
    let activeModal = null;
    let modalDismissed = false;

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
        badge.textContent = 'Send';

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
        const box = document.createElement('div');
        box.className = 'seller-request__confirmation';

        const statusRow = document.createElement('div');
        statusRow.className = 'seller-request__status-row';

        const title = document.createElement('h2');
        title.className = 'seller-request__confirm-title';
        title.textContent = 'Application submitted';

        const sentPill = document.createElement('span');
        sentPill.className = 'seller-request__sent-pill';
        sentPill.textContent = 'Send';

        statusRow.append(title, sentPill);

        const queueNote = document.createElement('p');
        queueNote.className = 'seller-request__queue-note';
        queueNote.textContent = 'Your request has been sent and will be answered according to the order in the list.';

        const submittedUrls = state.submittedRequest?.urls?.length
            ? state.submittedRequest.urls
            : draftUrls.map((item) => item.trim()).filter(Boolean);

        const summary = document.createElement('div');
        summary.className = 'seller-request__confirm-summary';
        addSummaryItem(summary, 'Applicant', state.applicantName);
        addSummaryItem(summary, 'Title', state.submittedRequest?.title || draftTitle.trim() || state.applicantName);
        if (submittedUrls.length) {
            addSummaryItem(summary, 'Website / Store URLs', submittedUrls.join('\n'));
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
        titleLabel.textContent = 'Title (optional)';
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

        // 3 Website / Store URLs (opcionales)
        const urlGroup = document.createElement('div');
        urlGroup.className = 'seller-request__group';

        const urlLabel = document.createElement('label');
        urlLabel.className = 'seller-request__label';
        urlLabel.htmlFor = 'seller-request-url-0';
        urlLabel.textContent = 'Website / Store URLs (optional)';
        urlGroup.append(urlLabel);

        draftUrls.forEach((value, index) => {
            const urlInput = document.createElement('input');
            urlInput.id = `seller-request-url-${index}`;
            urlInput.name = `url-${index + 1}`;
            urlInput.type = 'url';
            urlInput.className = 'seller-request__input';
            urlInput.placeholder = 'https://example.com';
            urlInput.required = false;
            urlInput.value = value;

            const fieldErr = state.urlErrors?.[index] ?? null;
            urlInput.setAttribute('aria-invalid', String(Boolean(fieldErr)));

            urlInput.addEventListener('input', () => {
                draftUrls[index] = urlInput.value;
                vm.clearFieldError();
            });

            urlGroup.append(urlInput);

            if (fieldErr) {
                const urlErr = document.createElement('p');
                urlErr.className = 'seller-request__field-error';
                urlErr.setAttribute('role', 'alert');
                urlErr.textContent = fieldErr;
                urlGroup.append(urlErr);
            }
        });

        const urlHint = document.createElement('span');
        urlHint.className = 'seller-request__subhint';
        const urlExample = document.createElement('span');
        urlExample.className = 'seller-request__url-example';
        urlExample.textContent = 'https://example.com';
        urlHint.append('Optional. Must start with http:// or https:// (e.g. ', urlExample, ').');
        urlGroup.append(urlHint);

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

        form.append(nameGroup, titleGroup, urlGroup, descGroup, queueNote);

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
            draftDescription = textarea.value;
            vm.submit({
                title: draftTitle,
                urls: [...draftUrls],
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
        closeModal();
        unsubscribe();
        vm.dispose?.();
    };
}
