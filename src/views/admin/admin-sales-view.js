import { createAdminPage, createErrorBanner } from './admin-layout.js';
import { ADMIN_SALES_STATUS } from '../../viewmodels/admin-sales-vm.js';
import { formatPrice } from '../../utils/format-price.js';

function formatDate(value, includeTime = false) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('es-BO', {
        dateStyle: 'medium',
        ...(includeTime ? { timeStyle: 'short' } : {}),
    }).format(date);
}

function createMetric(label, value, detail) {
    const card = document.createElement('article');
    card.className = 'admin-sales__metric';
    const labelElement = document.createElement('span');
    labelElement.textContent = label;
    const valueElement = document.createElement('strong');
    valueElement.textContent = value;
    card.append(labelElement, valueElement);
    if (detail) {
        const detailElement = document.createElement('small');
        detailElement.textContent = detail;
        card.append(detailElement);
    }
    return card;
}

function createFilters(state, vm) {
    const form = document.createElement('form');
    form.className = 'admin-sales__filters';

    const fields = [
        { key: 'startDate', label: 'Start date', type: 'date' },
        { key: 'endDate', label: 'End date', type: 'date' },
    ].map(({ key, label, type }) => {
        const field = document.createElement('label');
        const text = document.createElement('span');
        text.textContent = label;
        const input = document.createElement('input');
        input.type = type;
        input.name = key;
        input.value = state.filters[key];
        field.append(text, input);
        return field;
    });

    const statusField = document.createElement('label');
    const statusLabel = document.createElement('span');
    statusLabel.textContent = 'Status';
    const status = document.createElement('select');
    status.name = 'status';
    [['all', 'All orders'], ['paid', 'Paid'], ['cancelled', 'Cancelled']].forEach(([value, label]) => {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = label;
        status.append(option);
    });
    status.value = state.filters.status;
    statusField.append(statusLabel, status);

    const apply = document.createElement('button');
    apply.type = 'submit';
    apply.className = 'admin-btn admin-btn--accept';
    apply.textContent = 'Apply';
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'admin-btn admin-btn--ghost';
    clear.textContent = 'Clear';
    clear.addEventListener('click', vm.clearFilters);

    form.append(...fields, statusField, apply, clear);
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const data = new FormData(form);
        vm.setFilters({
            startDate: String(data.get('startDate') ?? ''),
            endDate: String(data.get('endDate') ?? ''),
            status: String(data.get('status') ?? 'all'),
        });
    });
    return form;
}

function createDailyChart(dailyRevenue) {
    const section = document.createElement('section');
    section.className = 'admin-sales__panel';
    const title = document.createElement('h2');
    title.textContent = 'Revenue by day';
    section.append(title);

    if (!dailyRevenue.length) {
        const empty = document.createElement('p');
        empty.className = 'admin-sales__empty';
        empty.textContent = 'No paid orders in this period.';
        section.append(empty);
        return section;
    }

    const chart = document.createElement('div');
    chart.className = 'admin-sales__chart';
    const maximum = Math.max(...dailyRevenue.map((entry) => entry.revenue), 1);
    dailyRevenue.slice(-14).forEach((entry) => {
        const column = document.createElement('div');
        column.className = 'admin-sales__column';
        column.title = `${formatDate(entry.date)}: ${formatPrice(entry.revenue)}`;
        const value = document.createElement('span');
        value.className = 'admin-sales__bar-value';
        value.textContent = formatPrice(entry.revenue);
        const bar = document.createElement('div');
        bar.className = 'admin-sales__bar';
        bar.style.height = `${Math.max(6, (entry.revenue / maximum) * 180)}px`;
        const label = document.createElement('small');
        label.textContent = new Intl.DateTimeFormat('es-BO', { day: '2-digit', month: 'short' })
            .format(new Date(`${entry.date}T00:00:00`));
        column.append(value, bar, label);
        chart.append(column);
    });
    section.append(chart);
    return section;
}

function createTopProducts(topProducts) {
    const section = document.createElement('section');
    section.className = 'admin-sales__panel';
    const title = document.createElement('h2');
    title.textContent = 'Best-selling products';
    section.append(title);

    if (!topProducts.length) {
        const empty = document.createElement('p');
        empty.className = 'admin-sales__empty';
        empty.textContent = 'No product sales in this period.';
        section.append(empty);
        return section;
    }

    const list = document.createElement('ol');
    list.className = 'admin-sales__products';
    const maximum = topProducts[0]?.quantity || 1;
    topProducts.slice(0, 8).forEach((product) => {
        const row = document.createElement('li');
        const info = document.createElement('div');
        const name = document.createElement('strong');
        name.textContent = product.productName;
        const values = document.createElement('span');
        values.textContent = `${product.quantity} units · ${formatPrice(product.revenue)}`;
        info.append(name, values);
        const track = document.createElement('div');
        track.className = 'admin-sales__track';
        const fill = document.createElement('div');
        fill.style.width = `${(product.quantity / maximum) * 100}%`;
        track.append(fill);
        row.append(info, track);
        list.append(row);
    });
    section.append(list);
    return section;
}

function createOrdersTable(orders) {
    const section = document.createElement('section');
    section.className = 'admin-sales__panel admin-sales__orders';
    const title = document.createElement('h2');
    title.textContent = `Orders (${orders.length})`;
    section.append(title);

    if (!orders.length) {
        const empty = document.createElement('p');
        empty.className = 'admin-sales__empty';
        empty.textContent = 'No orders match the selected filters.';
        section.append(empty);
        return section;
    }

    const wrap = document.createElement('div');
    wrap.className = 'admin-table-wrap';
    const table = document.createElement('table');
    table.className = 'admin-table';
    const head = document.createElement('thead');
    const headRow = document.createElement('tr');
    ['Order', 'Date', 'Buyer', 'Status', 'Products', 'Units', 'Total'].forEach((label) => {
        const th = document.createElement('th');
        th.textContent = label;
        headRow.append(th);
    });
    head.append(headRow);
    const body = document.createElement('tbody');
    orders.forEach((order) => {
        const row = document.createElement('tr');
        const values = [
            `#${order.orderId}`,
            formatDate(order.createdAt, true),
            order.buyerId || '—',
            order.status,
            order.items
                .map((item) => `${item.quantity}× ${item.productName}`)
                .join(', ') || 'No items',
            String(order.items.reduce((total, item) => total + item.quantity, 0)),
            formatPrice(order.totalAmount),
        ];
        values.forEach((value, index) => {
            const cell = document.createElement('td');
            cell.textContent = value;
            if (index === 2) cell.className = 'admin-sales__buyer';
            if (index === 3) cell.className = `admin-sales__status admin-sales__status--${order.status}`;
            if (index === 4) cell.className = 'admin-sales__order-items';
            row.append(cell);
        });
        body.append(row);
    });
    table.append(head, body);
    wrap.append(table);
    section.append(wrap);
    return section;
}

export function renderAdminSales(root, vm) {
    const { page, body } = createAdminPage({
        title: 'Sales analytics',
        intro: 'Explore revenue, order performance and your best-selling products.',
        activeTab: 'sales',
    });
    root.replaceChildren(page);

    function render(state) {
        if (state.status === ADMIN_SALES_STATUS.LOADING) {
            const loading = document.createElement('p');
            loading.className = 'admin-sales__loading';
            loading.textContent = 'Loading sales analytics…';
            body.replaceChildren(loading);
            return;
        }
        if (state.status === ADMIN_SALES_STATUS.ERROR) {
            body.replaceChildren(createErrorBanner(state.error, vm.retry));
            return;
        }

        const summary = state.summary;
        const metrics = document.createElement('section');
        metrics.className = 'admin-sales__metrics';
        metrics.append(
            createMetric('Revenue', formatPrice(summary.totalRevenue), 'Paid orders'),
            createMetric('Orders', String(summary.orderCount), `${summary.paidCount} paid · ${summary.cancelledCount} cancelled`),
            createMetric('Units sold', String(summary.soldUnits), 'Paid products'),
            createMetric('Average order', formatPrice(summary.averageOrder), `${summary.paymentRate.toFixed(1)}% payment rate`),
        );

        const charts = document.createElement('div');
        charts.className = 'admin-sales__charts';
        charts.append(createDailyChart(summary.dailyRevenue), createTopProducts(summary.topProducts));
        body.replaceChildren(
            createFilters(state, vm),
            metrics,
            charts,
            createOrdersTable(state.orders),
        );
    }

    render(vm.state.value);
    return vm.state.subscribe(render);
}
