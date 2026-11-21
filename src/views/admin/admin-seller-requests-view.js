import '../catalog/templates/fiter-select.js';
import { createPagination } from '../catalog/templates/pagination.js';
import { createBadge } from '../product-detail/templates/badge.js';
import {
    createAdminPage,
    createErrorBanner,
    createSkeletonRows,
} from './admin-layout.js';
import { ADMIN_REQUESTS_STATUS } from '../../viewmodels/admin-seller-requests-vm.js';

const STATUS_FILTER_OPTIONS = [
    { value: 'PENDING', label: 'PENDING' },
    { value: 'APPROVED', label: 'APPROVED' },
    { value: 'DENIED', label: 'DENIED' },
];

/**
 * Admin seller-requests view (FE-US-20, S2): NAME / DATE REQUEST / STATUS
 * table from GET /seller-requests with a status filter and pagination.
 */
export function renderAdminSellerRequests(root, vm) {
    const { page, body } = createAdminPage({
        title: 'Seller requests',
        intro: 'Requests from buyers who want to become sellers.',
        activeTab: 'requests',
    });
    root.replaceChildren(page);

    const errorSlot = document.createElement('div');
    const toolbar = document.createElement('div');
    toolbar.className = 'admin__toolbar';

    const count = document.createElement('span');
    count.className = 'admin__count';

    const filter = document.createElement('qatu-filter-select');
    filter.setAttribute('label', 'Status');
    filter.options = STATUS_FILTER_OPTIONS;
    filter.addEventListener('filter-change', (event) => {
        vm.setStatusFilter(event.detail.value);
    });
    toolbar.append(count, filter);

    const content = document.createElement('section');
    content.className = 'admin__content';

    const paginationSlot = document.createElement('div');

    body.append(errorSlot, toolbar, content, paginationSlot);

    function renderCount(total) {
        count.textContent = total === 1 ? '1 request' : `${total} requests`;
    }

    function createTable(requests) {
        const wrap = document.createElement('div');
        wrap.className = 'admin-table-wrap';

        const table = document.createElement('table');
        table.className = 'admin-table';

        const head = document.createElement('thead');
        const headRow = document.createElement('tr');
        ['NAME', 'DATE REQUEST', 'STATUS'].forEach((label) => {
            const th = document.createElement('th');
            th.scope = 'col';
            th.textContent = label;
            headRow.append(th);
        });
        head.append(headRow);

        const tableBody = document.createElement('tbody');
        requests.forEach((request) => {
            const row = document.createElement('tr');
            row.className = 'admin-table__row--clickable';

            const name = document.createElement('td');
            name.className = 'admin-table__name';

            const link = document.createElement('a');
            link.className = 'admin-table__link';
            link.href = `/admin/seller-requests/${encodeURIComponent(String(request.id))}`;
            link.textContent = request.name;
            name.append(link);

            const date = document.createElement('td');
            date.textContent = request.dateLabel;

            const status = document.createElement('td');
            // `statusTone` uses the same values as BADGE_TONES (muted/success/danger).
            status.append(createBadge(request.statusLabel, request.statusTone));

            row.addEventListener('click', (event) => {
                if (event.target.closest('a')) return;
                link.click();
            });

            row.append(name, date, status);
            tableBody.append(row);
        });

        table.append(head, tableBody);
        wrap.append(table);
        return wrap;
    }

    function renderEmpty(selectedStatus) {
        const empty = document.createElement('div');
        empty.className = 'admin__empty';

        const title = document.createElement('h2');
        const message = document.createElement('p');

        if (selectedStatus) {
            title.textContent = 'No requests in this status';
            message.textContent = `There are no seller requests with status ${selectedStatus}.`;
        } else {
            title.textContent = 'No seller requests yet';
            message.textContent = 'When buyers ask to become sellers, they show up here.';
        }
        empty.append(title, message);

        if (selectedStatus) {
            const clear = document.createElement('button');
            clear.type = 'button';
            clear.textContent = 'View all requests';
            clear.addEventListener('click', () => vm.setStatusFilter(''));
            empty.append(clear);
        }
        return empty;
    }

    function render(state) {
        filter.value = state.selectedStatus;

        if (state.status === ADMIN_REQUESTS_STATUS.ERROR) {
            errorSlot.replaceChildren(createErrorBanner(state.error, vm.retry));
            content.replaceChildren();
            paginationSlot.replaceChildren();
            renderCount(0);
            return;
        }

        errorSlot.replaceChildren();
        renderCount(state.total);

        if (state.status === ADMIN_REQUESTS_STATUS.LOADING) {
            const skeleton = createSkeletonRows(5);
            const status = document.createElement('span');
            status.className = 'admin__sr-only';
            status.textContent = 'Loading seller requests…';
            content.replaceChildren(skeleton, status);
            paginationSlot.replaceChildren();
            return;
        }

        if (state.status === ADMIN_REQUESTS_STATUS.EMPTY) {
            content.replaceChildren(renderEmpty(state.selectedStatus));
            paginationSlot.replaceChildren();
            return;
        }

        content.replaceChildren(createTable(state.requests));
        paginationSlot.replaceChildren(createPagination({
            meta: { page: state.page, totalPages: state.totalPages },
            onPageChange: vm.setPage,
        }));
    }

    render(vm.state.value);
    return vm.state.subscribe(render);
}
