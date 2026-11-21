import { createPagination } from '../catalog/templates/pagination.js';
import { USER_ROLES } from '../../models/admin-users-model.js';
import {
    createAdminPage,
    createErrorBanner,
    createSuccessBanner,
    createSkeletonRows,
} from './admin-layout.js';
import { ADMIN_USERS_STATUS } from '../../viewmodels/admin-users-vm.js';

/**
 * Admin manage-users view (FE-US-20, S3): users list (name + current role)
 * with a per-row role control that calls PATCH /users/{userId}.
 * The control reverts to the stored role when the server rejects the change
 * (INVALID_ROLE / USER_NOT_FOUND surface in the error banner).
 */
export function renderAdminUsers(root, vm) {
    const { page, body } = createAdminPage({
        title: 'Manage users',
        intro: 'Change the role of the people in the marketplace.',
        activeTab: 'users',
    });
    root.replaceChildren(page);

    const errorSlot = document.createElement('div');
    const toolbar = document.createElement('div');
    toolbar.className = 'admin__toolbar';

    const count = document.createElement('span');
    count.className = 'admin__count';
    toolbar.append(count);

    const content = document.createElement('section');
    content.className = 'admin__content';

    const paginationSlot = document.createElement('div');

    body.append(errorSlot, toolbar, content, paginationSlot);

    function renderCount(total) {
        count.textContent = total === 1 ? '1 user' : `${total} users`;
    }

    function createRoleCell(user, state) {
        const cell = document.createElement('td');
        const saving = state.savingId != null;
        const isSavingThisRow = saving && state.savingId === String(user.id);

        const select = document.createElement('select');
        select.className = 'admin-role-select';
        select.setAttribute('aria-label', `Role for ${user.name}`);
        select.disabled = saving;

        USER_ROLES.forEach((role) => {
            const option = document.createElement('option');
            option.value = role;
            option.textContent = role;
            select.append(option);
        });

        // While saving this row, show the requested role; otherwise the stored one.
        select.value = isSavingThisRow ? state.pendingRole : user.role;
        select.addEventListener('change', (event) => {
            vm.changeRole(user.id, event.target.value);
        });
        cell.append(select);

        if (isSavingThisRow) {
            const status = document.createElement('span');
            status.className = 'admin-row-status';
            status.textContent = 'Saving…';
            cell.append(status);
        }
        return cell;
    }

    function createTable(users, state) {
        const wrap = document.createElement('div');
        wrap.className = 'admin-table-wrap';

        const table = document.createElement('table');
        table.className = 'admin-table';

        const head = document.createElement('thead');
        const headRow = document.createElement('tr');
        ['NAME', 'ROLE'].forEach((label) => {
            const th = document.createElement('th');
            th.scope = 'col';
            th.textContent = label;
            headRow.append(th);
        });
        head.append(headRow);

        const tableBody = document.createElement('tbody');
        users.forEach((user) => {
            const row = document.createElement('tr');

            const name = document.createElement('td');
            name.className = 'admin-table__name';
            name.textContent = user.name;

            row.append(name, createRoleCell(user, state));
            tableBody.append(row);
        });

        table.append(head, tableBody);
        wrap.append(table);
        return wrap;
    }

    function renderEmpty() {
        const empty = document.createElement('div');
        empty.className = 'admin__empty';

        const title = document.createElement('h2');
        title.textContent = 'No users found';
        const message = document.createElement('p');
        message.textContent = 'There are no users to manage yet.';
        empty.append(title, message);
        return empty;
    }

    function render(state) {
        // Load failures, role-change failures and save confirmations share the top banner slot.
        const bannerMessage = state.error ?? state.actionError;
        if (bannerMessage) {
            errorSlot.replaceChildren(createErrorBanner(bannerMessage, state.error ? vm.retry : null));
        } else if (state.actionMessage) {
            errorSlot.replaceChildren(createSuccessBanner(state.actionMessage, vm.clearMessage));
        } else {
            errorSlot.replaceChildren();
        }

        renderCount(state.total);

        if (state.status === ADMIN_USERS_STATUS.LOADING) {
            const skeleton = createSkeletonRows(6);
            const status = document.createElement('span');
            status.className = 'admin__sr-only';
            status.textContent = 'Loading users…';
            content.replaceChildren(skeleton, status);
            paginationSlot.replaceChildren();
            return;
        }

        if (state.status === ADMIN_USERS_STATUS.ERROR) {
            content.replaceChildren();
            paginationSlot.replaceChildren();
            return;
        }

        if (state.status === ADMIN_USERS_STATUS.EMPTY) {
            content.replaceChildren(renderEmpty());
            paginationSlot.replaceChildren();
            return;
        }

        content.replaceChildren(createTable(state.users, state));
        paginationSlot.replaceChildren(createPagination({
            meta: { page: state.page, totalPages: state.totalPages },
            onPageChange: vm.setPage,
        }));
    }

    render(vm.state.value);
    return vm.state.subscribe(render);
}
