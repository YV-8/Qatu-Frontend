import { formatPrice } from '../../../utils/format-price.js';
import cartItemCss from './cart-item.css?inline';

const cartItemStyleSheet = new CSSStyleSheet();
cartItemStyleSheet.replaceSync(cartItemCss);

class CartTemplate extends HTMLElement {
  constructor() {
    super();
    this._product = null;
    this.attachShadow({ mode: 'open' });
    this.shadowRoot.adoptedStyleSheets = [cartItemStyleSheet];
    this.shadowRoot.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-action]');
      if (!button || button.disabled) return;

      this.dispatchEvent(new CustomEvent('cart-action', {
        bubbles: true,
        composed: true,
        detail: { action: button.dataset.action, id: button.dataset.id },
      }));
    });
  }

  set product(value) {
    this._product = value;
    this.render();
  }

  get product() {
    return this._product;
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this._product) return;

    const product = this._product;
    const html = `
      <div class="card">
        <div class="product">
          <img class="image" src="${this.escapeHtml(product.image)}" alt="${this.escapeHtml(product.name)}" loading="lazy" />
          <div>
            <h2 class="name">${this.escapeHtml(product.name)}</h2>
            <p class="details">${this.escapeHtml((product.categories ?? []).join(', ') || 'Uncategorized')}</p>
          </div>
        </div>
        <div class="quantity" role="group" aria-label="Quantity of ${this.escapeHtml(product.name)}">
          <button class="qty-btn decrease" type="button" data-action="decrease" data-id="${this.escapeHtml(product.id)}" ${product.quantity === 1 ? 'disabled' : ''} aria-label="Decrease quantity of ${this.escapeHtml(product.name)}">−</button>
          <span class="quantity-value">${product.quantity}</span>
          <button class="qty-btn increase" type="button" data-action="increase" data-id="${this.escapeHtml(product.id)}" aria-label="Increase quantity of ${this.escapeHtml(product.name)}">+</button>
        </div>
        <div class="price-block">
          <p class="subtotal">${formatPrice(product.price * product.quantity)}</p>
          <p class="unit-price">${formatPrice(product.price)} each</p>
          <button class="remove" type="button" data-action="remove" data-id="${this.escapeHtml(product.id)}" aria-label="Remove ${this.escapeHtml(product.name)} from cart">Remove</button>
        </div>
      </div>
    `;
    this.shadowRoot.innerHTML = html;
  }

  escapeHtml(text) {
    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    };
    return String(text ?? '').replace(/[&<>"']/g, char => map[char]);
  }
}

customElements.define('cart-template', CartTemplate);