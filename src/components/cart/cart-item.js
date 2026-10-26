import cartItemCss from './cart-item.css?inline';
import { formatPrice } from '../../utils/format-price.js';
import { shadowBaseSheet } from '../../styles/shadow-base.js';

const cartItemStyleSheet = new CSSStyleSheet();
cartItemStyleSheet.replaceSync(cartItemCss);

class CartItem extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.shadowRoot.adoptedStyleSheets = [shadowBaseSheet, cartItemStyleSheet];
    
    this._product = null;

    this.card = document.createElement('div');
    this.card.className = 'card';

    this.productContainer = document.createElement('div');
    this.productContainer.className = 'product';
    this.image = document.createElement('img');
    this.image.className = 'image';
    this.image.loading = 'lazy';

    const description = document.createElement('div');
    this.nameElement = document.createElement('h2');
    this.nameElement.className = 'name';
    this.detailsElement = document.createElement('p');
    this.detailsElement.className = 'details';
    description.append(this.nameElement, this.detailsElement);
    this.productContainer.append(this.image, description);

    this.quantityContainer = document.createElement('div');
    this.quantityContainer.className = 'quantity';
    this.quantityContainer.setAttribute('role', 'group');
    this.decreaseButton = this.createActionButton('decrease', '−');
    this.quantityValue = document.createElement('span');
    this.quantityValue.className = 'quantity-value';
    this.increaseButton = this.createActionButton('increase', '+');
    this.quantityContainer.append(this.decreaseButton, this.quantityValue, this.increaseButton);

    this.priceBlock = document.createElement('div');
    this.priceBlock.className = 'price-block';
    this.subtotalElement = document.createElement('p');
    this.subtotalElement.className = 'subtotal';
    this.unitPriceElement = document.createElement('p');
    this.unitPriceElement.className = 'unit-price';
    this.removeButton = this.createActionButton('remove', 'Remove');
    this.removeButton.className = 'remove';
    this.priceBlock.append(this.subtotalElement, this.unitPriceElement, this.removeButton);

    this.card.append(this.productContainer, this.quantityContainer, this.priceBlock);
    this.shadowRoot.appendChild(this.card);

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
    this.image.src = product.image;
    this.image.alt = product.name;
    this.nameElement.textContent = product.name;
    this.detailsElement.textContent = product.details;
    this.quantityContainer.setAttribute('aria-label', `Quantity of ${product.name}`);
    this.quantityValue.textContent = product.quantity;
    this.subtotalElement.textContent = formatPrice(product.price * product.quantity, 'MXN', 'en-MX');
    this.unitPriceElement.textContent = `${formatPrice(product.price, 'MXN', 'en-MX')} each`;

    this.card.querySelectorAll('[data-action]').forEach((button) => {
      button.dataset.id = product.id;
    });
    this.decreaseButton.disabled = product.quantity === 1;
    this.decreaseButton.setAttribute('aria-label', `Decrease quantity of ${product.name}`);
    this.increaseButton.setAttribute('aria-label', `Increase quantity of ${product.name}`);
    this.removeButton.setAttribute('aria-label', `Remove ${product.name} from cart`);
  }

  createActionButton(action, label) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.action = action;
    button.textContent = label;
    return button;
  }
}

customElements.define('cart-item', CartItem);