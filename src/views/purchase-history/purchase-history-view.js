import './purchase-history-view.css';
import { createBadge } from '../product-detail/templates/badge.js';
import { PURCHASE_HISTORY_STATUS } from '../../viewmodels/purchase-history-vm.js';

function createSkeletonCard() {
    const card = document.createElement('div');
    card.className = 'purchase-history__skeleton-card';
    card.innerHTML = `
        <div class="purchase-history__skeleton-head">
            <span class="purchase-history__skeleton-bar purchase-history__skeleton-bar--title"></span>
            <span class="purchase-history__skeleton-bar purchase-history__skeleton-bar--badge"></span>
        </div>
        <span class="purchase-history__skeleton-bar purchase-history__skeleton-bar--line"></span>
        <span class="purchase-history__skeleton-bar purchase-history__skeleton-bar--short"></span>
        <div class="purchase-history__skeleton-foot">
            <span class="purchase-history__skeleton-bar purchase-history__skeleton-bar--total"></span>
        </div>
    `;
    return card;
}

function renderLoading() {
    const wrap = document.createElement('div');
    wrap.className = 'purchase-history__loading';

    const list = document.createElement('div');
    list.className = 'purchase-history__skeleton-list';
    list.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 3; i += 1) {
        list.append(createSkeletonCard());
    }

    const status = document.createElement('span');
    status.className = 'purchase-history__sr-only';
    status.setAttribute('role', 'status');
    status.textContent = 'Loading purchase history…';

    wrap.append(list, status);
    return wrap;
}

function renderEmpty() {
    const box = document.createElement('div');
    box.className = 'purchase-history__empty';

    const title = document.createElement('h2');
    title.textContent = 'No purchases yet';

    const message = document.createElement('p');
    message.textContent = 'When you buy products on Qatu, your orders, items, and statuses will appear here.';

    const explore = document.createElement('a');
    explore.className = 'purchase-history__cta';
    explore.href = '/';
    explore.textContent = 'Explore catalog';

    box.append(title, message, explore);
    return box;
}

function renderError(message, onRetry) {
    const banner = document.createElement('div');
    banner.className = 'purchase-history__error';
    banner.setAttribute('role', 'alert');

    const text = document.createElement('span');
    text.textContent = message;

    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'purchase-history__retry';
    retry.textContent = 'Retry';
    retry.addEventListener('click', () => onRetry?.());

    banner.append(text, retry);
    return banner;
}

function renderOrderCard(order) {
    const card = document.createElement('article');
    card.className = 'purchase-card';

    const header = document.createElement('div');
    header.className = 'purchase-card__header';

    const meta = document.createElement('div');
    meta.className = 'purchase-card__meta';

    const title = document.createElement('h2');
    title.className = 'purchase-card__title';
    title.textContent = order.orderLabel;

    const date = document.createElement('p');
    date.className = 'purchase-card__date';
    date.textContent = order.dateLabel;

    meta.append(title, date);
    header.append(meta, createBadge(order.statusLabel, order.statusTone));

    const itemsList = document.createElement('ul');
    itemsList.className = 'purchase-card__items';

    if (order.items.length) {
        order.items.forEach((item) => {
            const li = document.createElement('li');
            li.className = 'purchase-card__item';

            const nameWrap = document.createElement('div');
            nameWrap.className = 'purchase-card__item-info';

            if (item.productId != null) {
                const link = document.createElement('a');
                link.className = 'purchase-card__item-link';
                link.href = `/products/${encodeURIComponent(String(item.productId))}`;
                link.textContent = item.productName;
                nameWrap.append(link);
            } else {
                const name = document.createElement('span');
                name.className = 'purchase-card__item-name';
                name.textContent = item.productName;
                nameWrap.append(name);
            }

            const qty = document.createElement('span');
            qty.className = 'purchase-card__item-qty';
            qty.textContent = `× ${item.quantity} · ${item.unitPriceLabel}`;
            nameWrap.append(qty);

            const lineTotal = document.createElement('span');
            lineTotal.className = 'purchase-card__item-total';
            lineTotal.textContent = item.lineTotalLabel;

            li.append(nameWrap, lineTotal);
            itemsList.append(li);
        });
    } else {
        const emptyItem = document.createElement('li');
        emptyItem.className = 'purchase-card__item purchase-card__item--empty';
        emptyItem.textContent = 'No item details available.';
        itemsList.append(emptyItem);
    }

    const footer = document.createElement('div');
    footer.className = 'purchase-card__footer';

    const totalLabel = document.createElement('span');
    totalLabel.className = 'purchase-card__total-label';
    totalLabel.textContent = 'Total';

    const totalValue = document.createElement('strong');
    totalValue.className = 'purchase-card__total-value';
    totalValue.textContent = order.totalLabel;

    footer.append(totalLabel, totalValue);
    card.append(header, itemsList, footer);
    return card;
}

export function renderPurchaseHistory(root, vm) {
    const page = document.createElement('main');
    page.className = 'purchase-history';

    const header = document.createElement('header');
    header.className = 'purchase-history__header';

    const eyebrow = document.createElement('p');
    eyebrow.className = 'purchase-history__eyebrow';
    eyebrow.textContent = 'My account';

    const heading = document.createElement('h1');
    heading.textContent = 'Purchase history';

    const intro = document.createElement('p');
    intro.className = 'purchase-history__intro';
    intro.textContent = 'Review your past orders, purchased products, and current statuses.';

    header.append(eyebrow, heading, intro);

    const summary = document.createElement('p');
    summary.className = 'purchase-history__count';

    const content = document.createElement('section');
    content.className = 'purchase-history__content';
    content.setAttribute('aria-live', 'polite');

    page.append(header, summary, content);
    root.replaceChildren(page);

    function render(state) {
        if (state.status === PURCHASE_HISTORY_STATUS.LOADING) {
            summary.textContent = '';
            content.replaceChildren(renderLoading());
            return;
        }

        if (state.status === PURCHASE_HISTORY_STATUS.ERROR) {
            summary.textContent = '';
            content.replaceChildren(renderError(state.error, vm.retry));
            return;
        }

        if (state.status === PURCHASE_HISTORY_STATUS.EMPTY) {
            summary.textContent = '0 purchases';
            content.replaceChildren(renderEmpty());
            return;
        }

        const count = state.orders.length;
        summary.textContent = count === 1 ? '1 purchase' : `${count} purchases`;

        const list = document.createElement('div');
        list.className = 'purchase-history__list';
        state.orders.forEach((order) => list.append(renderOrderCard(order)));
        content.replaceChildren(list);
    }

    render(vm.state.value);
    return vm.state.subscribe(render);
}

