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
    this._purchase = null;

    this.page = document.createElement('main');
    this.page.className = 'page';
    this.shadowRoot.adoptedStyleSheets = [styleSheet];
    this.shadowRoot.appendChild(this.page);
  }

  set purchase(value) {
    this._purchase = value;
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this._purchase) {
      this.page.replaceChildren();
      return;
    }
    const { number, total, sellersNotified } = this._purchase;

    const card = document.createElement('section');
    card.className = 'purchase-card';
    card.setAttribute('aria-live', 'polite');

    const iconContainer = document.createElement('div');
    iconContainer.className = 'icon-container';
    iconContainer.append(createIcon());

    const title = document.createElement('h1');
    title.textContent = 'Purchase made!';

    const info = document.createElement('p');
    info.className = 'purchase-info';
    const parts = [`Purchase #${number}`, formatPrice(total, 'MXN', 'en-MX')];
    if (sellersNotified) parts.push('Sellers were notified');
    info.textContent = parts.join(' • ');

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
    note.textContent =
      'Create the purchase, empty the cart, and generate a notification for the seller.';

    card.append(iconContainer, title, info, actions, note);
    this.page.replaceChildren(card);
  }
}

customElements.define('purchase-confirmation-view', PurchaseConfirmationView);
