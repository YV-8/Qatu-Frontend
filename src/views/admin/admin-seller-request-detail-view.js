import { createBadge } from '../product-detail/templates/badge.js';
import {
    createAdminPage,
    createErrorBanner,
    createSuccessBanner,
    createSkeletonRows,
} from './admin-layout.js';
import { DETAIL_STATUS } from '../../viewmodels/admin-seller-request-detail-vm.js';
import { SELLER_REQUEST_STATUS } from '../../models/admin-seller-requests-model.js';

function createDetailField(labelText, valueNode) {
    const field = document.createElement('div');
    field.className = 'admin-detail__field';

    const label = document.createElement('span');
    label.className = 'admin-detail__label';
    label.textContent = labelText;

    const value = document.createElement('div');
    value.className = 'admin-detail__value';
    if (typeof valueNode === 'string') {
        value.textContent = valueNode || 'Not provided';
    } else {
        value.append(valueNode);
    }

    field.append(label, value);
    return field;
}

export function renderAdminSellerRequestDetail(root, vm) {
    const { page, body } = createAdminPage({
        title: 'Seller request',
        intro: 'Review the submitted application form and decide.',
        activeTab: 'requests',
    });
    root.replaceChildren(page);

    const backLink = document.createElement('a');
    backLink.className = 'admin-detail__back';
    backLink.href = '/admin/seller-requests';
    backLink.textContent = '← Back to seller requests';

    const bannerSlot = document.createElement('div');
    const contentSlot = document.createElement('div');

    body.append(backLink, bannerSlot, contentSlot);

    function render(state) {
        if (state.error || state.actionError) {
            bannerSlot.replaceChildren(
                createErrorBanner(state.error ?? state.actionError, state.error ? vm.retry : null),
            );
        } else if (state.actionMessage) {
            bannerSlot.replaceChildren(createSuccessBanner(state.actionMessage, vm.clearMessage));
        } else {
            bannerSlot.replaceChildren();
        }

        if (state.status === DETAIL_STATUS.LOADING) {
            contentSlot.replaceChildren(createSkeletonRows(4));
            return;
        }

        if (state.status === DETAIL_STATUS.NOT_FOUND) {
            const empty = document.createElement('div');
            empty.className = 'admin__empty';
            empty.innerHTML = '<h2>Request not found</h2><p>This seller request does not exist or could not be loaded.</p>';
            contentSlot.replaceChildren(empty);
            return;
        }

        if (state.status === DETAIL_STATUS.ERROR || !state.request) {
            contentSlot.replaceChildren();
            return;
        }

        const existingTextarea = contentSlot.querySelector('#reject-reason-input');
        if (
            existingTextarea
            && state.rejectMode
            && state.request.status === SELLER_REQUEST_STATUS.PENDING
        ) {
            existingTextarea.disabled = state.submitting;
            const counter = contentSlot.querySelector('.admin-detail__counter');
            if (counter) {
                counter.textContent = `${state.reason.trim().length} / 500`;
            }
            contentSlot.querySelectorAll('.admin-btn').forEach((btn) => {
                btn.disabled = state.submitting;
            });
            return;
        }

        const req = state.request;
        const card = document.createElement('section');
        card.className = 'admin-detail-card';

        const header = document.createElement('div');
        header.className = 'admin-detail__header';

        const identity = document.createElement('div');
        const heading = document.createElement('h2');
        heading.textContent = req.userName;
        const dateEl = document.createElement('p');
        dateEl.className = 'admin-detail__meta';
        dateEl.textContent = `Submitted: ${req.dateLabel}`;
        identity.append(heading, dateEl);

        header.append(identity, createBadge(req.statusLabel, req.statusTone));

        const fields = document.createElement('div');
        fields.className = 'admin-detail__fields';

        const socialsNode = document.createElement('div');
        socialsNode.className = 'admin-detail__socials';
        if (req.socialNetworks.length) {
            req.socialNetworks.forEach((network) => {
                const link = document.createElement('a');
                link.className = 'admin-detail__social-link';
                link.href = network.url;
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                link.textContent = `${network.name}: ${network.url}`;
                socialsNode.append(link);
            });
        } else {
            socialsNode.textContent = 'No social networks provided';
        }

        fields.append(
            createDetailField('Store / Business Title', req.title || 'Not provided'),
            createDetailField('Phone Number', req.phoneNumber || 'Not provided'),
            createDetailField('Description', req.description || 'Not provided'),
            createDetailField('Social Networks', socialsNode),
        );

        if (req.reviewNote) {
            fields.append(createDetailField('Rejection Reason', req.reviewNote));
        }

        card.append(header, fields);

        if (req.status === SELLER_REQUEST_STATUS.PENDING) {
            const actionsWrap = document.createElement('div');
            actionsWrap.className = 'admin-detail__actions';

            const buttonsRow = document.createElement('div');
            buttonsRow.className = 'admin-detail__buttons';

            const acceptBtn = document.createElement('button');
            acceptBtn.type = 'button';
            acceptBtn.className = 'admin-btn admin-btn--accept';
            acceptBtn.disabled = state.submitting;
            acceptBtn.textContent = state.submitting && !state.rejectMode ? 'Approving…' : 'Accept';
            acceptBtn.addEventListener('click', () => vm.approve());

            const rejectBtn = document.createElement('button');
            rejectBtn.type = 'button';
            rejectBtn.className = 'admin-btn admin-btn--reject';
            rejectBtn.disabled = state.submitting;
            rejectBtn.textContent = 'Reject';
            rejectBtn.addEventListener('click', () => vm.openReject());

            buttonsRow.append(acceptBtn, rejectBtn);
            actionsWrap.append(buttonsRow);

            if (state.rejectMode) {
                const rejectBox = document.createElement('div');
                rejectBox.className = 'admin-detail__reject-box';

                const label = document.createElement('label');
                label.className = 'admin-detail__label';
                label.setAttribute('for', 'reject-reason-input');
                label.textContent = 'Reason for rejection (10 to 500 characters)';

                const textarea = document.createElement('textarea');
                textarea.id = 'reject-reason-input';
                textarea.className = 'admin-detail__textarea';
                textarea.rows = 4;
                textarea.maxLength = 500;
                textarea.placeholder = 'Explain why the seller application is being rejected...';
                textarea.value = state.reason;
                textarea.disabled = state.submitting;

                const counter = document.createElement('span');
                counter.className = 'admin-detail__counter';
                counter.textContent = `${state.reason.trim().length} / 500`;

                textarea.addEventListener('input', (event) => {
                    vm.setReason(event.target.value);
                });

                const rejectActions = document.createElement('div');
                rejectActions.className = 'admin-detail__buttons';

                const confirmRejectBtn = document.createElement('button');
                confirmRejectBtn.type = 'button';
                confirmRejectBtn.className = 'admin-btn admin-btn--reject';
                confirmRejectBtn.disabled = state.submitting;
                confirmRejectBtn.textContent = state.submitting ? 'Rejecting…' : 'Confirm reject';
                confirmRejectBtn.addEventListener('click', () => vm.confirmReject());

                const cancelBtn = document.createElement('button');
                cancelBtn.type = 'button';
                cancelBtn.className = 'admin-btn admin-btn--ghost';
                cancelBtn.disabled = state.submitting;
                cancelBtn.textContent = 'Cancel';
                cancelBtn.addEventListener('click', () => vm.cancelReject());

                rejectActions.append(confirmRejectBtn, cancelBtn);
                rejectBox.append(label, textarea, counter, rejectActions);
                actionsWrap.append(rejectBox);
            }

            card.append(actionsWrap);
        }

        contentSlot.replaceChildren(card);
    }

    render(vm.state.value);
    return vm.state.subscribe(render);
}

