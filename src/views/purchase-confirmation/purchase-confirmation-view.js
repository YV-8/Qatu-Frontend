import css from './purchase-confirmation-view.css?inline';
import { formatPrice } from '../../utils/format-price.js';

const styleSheet = new CSSStyleSheet();
styleSheet.replaceSync(css);

function createIcon() {
  const img = document.createElement('img');
  img.src = '/purchase.svg';
  img.alt = '';
  return img;
}

class PurchaseConfirmationView extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._state = { purchase: null, submitting: false, error: null };

    this.page = document.createElement('main');
    this.page.className = 'page';
    this.shadowRoot.adoptedStyleSheets = [styleSheet];
    this.shadowRoot.appendChild(this.page);
  }

  set purchase(value) {
    this._state = { ...this._state, purchase: value };
    this.render();
  }

  set confirmationState(value) {
    this._state = {
      purchase: value?.purchase ?? null,
      submitting: Boolean(value?.submitting),
      error: value?.error ?? null,
    };
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    const { purchase, submitting, error } = this._state;
    if (submitting) {
      const loading = document.createElement('section');
      loading.className = 'purchase-card';
      loading.setAttribute('aria-live', 'polite');
      const title = document.createElement('h1');
      title.textContent = 'Confirming your order…';
      const message = document.createElement('p');
      message.textContent = 'Please wait while we process your purchase.';
      loading.append(title, message);
      this.page.replaceChildren(loading);
      return;
    }

    if (error) {
      const card = document.createElement('section');
      card.className = 'purchase-card purchase-card--error';
      card.setAttribute('role', 'alert');
      const title = document.createElement('h1');
      title.textContent = 'Order could not be created';
      const message = document.createElement('p');
      message.className = 'purchase-info';
      message.textContent = error;
      const back = document.createElement('a');
      back.className = 'btn btn-primary';
      back.href = '/cart';
      back.textContent = 'Return to cart';
      card.append(title, message, back);
      this.page.replaceChildren(card);
      return;
    }

    if (!purchase) {
      this.page.replaceChildren();
      return;
    }
    const {
      number,
      total,
      currency,
      status,
      items = [],
      sellersNotified,
    } = purchase;
    const paid = status === 'paid';

    const card = document.createElement('section');
    card.className = `purchase-card${paid ? '' : ' purchase-card--cancelled'}`;
    card.setAttribute('aria-live', 'polite');

    const iconContainer = document.createElement('div');
    iconContainer.className = 'icon-container';
    iconContainer.append(createIcon());

    const title = document.createElement('h1');
    title.textContent = paid ? 'Purchase made!' : 'Purchase cancelled';

    const info = document.createElement('p');
    info.className = 'purchase-info';
    const parts = [`Purchase #${number}`, formatPrice(total, currency), status];
    if (sellersNotified) parts.push('Sellers were notified');
    info.textContent = parts.join(' • ');

    const itemList = document.createElement('ul');
    itemList.className = 'purchase-items';
    items.forEach((item) => {
      const row = document.createElement('li');
      const name = document.createElement('span');
      name.textContent = item.productName || `Product #${item.productId}`;
      const detail = document.createElement('span');
      detail.textContent = `${item.quantity} × ${formatPrice(item.unitPrice, item.currency ?? currency)}`;
      row.append(name, detail);
      itemList.append(row);
    });

    const actions = document.createElement('div');
    actions.className = 'button-group';
    const purchasesLink = document.createElement('a');
    purchasesLink.className = 'btn btn-primary';
    purchasesLink.href = '/orders';
    purchasesLink.textContent = 'See my purchases';
    const catalogLink = document.createElement('a');
    catalogLink.className = 'btn btn-secondary';
    catalogLink.href = '/products';
    catalogLink.textContent = 'Return to catalog';
    actions.append(purchasesLink, catalogLink);

    const note = document.createElement('p');
    note.className = 'footer-note';
    note.textContent = paid
      ? 'Your order was confirmed and the cart was cleared.'
      : 'The order could not be paid, usually because one or more products are out of stock.';

    card.append(iconContainer, title, info, itemList, actions, note);
    this.page.replaceChildren(card);
  }
}

customElements.define('purchase-confirmation-view', PurchaseConfirmationView);
