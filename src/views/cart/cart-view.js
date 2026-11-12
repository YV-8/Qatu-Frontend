import './templates/cart-item.js';
import cartViewCss from './cart-view.css?inline';
import { formatPrice } from '../../utils/format-price.js';

const cartViewStyleSheet = new CSSStyleSheet();
cartViewStyleSheet.replaceSync(cartViewCss);

class CartView extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._cart = { items: [], itemCount: 0, total: 0 };

    this.page = document.createElement('main');
    this.page.className = 'page';

    this.heading = document.createElement('header');
    this.heading.className = 'heading';
    const headingInfo = document.createElement('div');
    const title = document.createElement('h1');
    title.textContent = 'Shopping cart';
    this.countElement = document.createElement('p');
    this.countElement.className = 'count';
    this.countElement.setAttribute('aria-live', 'polite');
    headingInfo.append(title, this.countElement);

    this.heading.append(headingInfo);

    this.content = document.createElement('div');
    this.content.className = 'content';
    this.page.append(this.heading, this.content);
    this.shadowRoot.adoptedStyleSheets = [cartViewStyleSheet];
    this.shadowRoot.appendChild(this.page);
  }

  set cart(value) {
    this._cart = value;
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    const { items, itemCount, total } = this._cart;
    const countLabel = itemCount === 1 ? '1 item' : `${itemCount} items`;
    this.countElement.textContent = countLabel;

    if (items.length === 0) {
      this.content.replaceChildren(this.renderEmptyState());
      return;
    }

    const layout = document.createElement('div');
    layout.className = 'layout';
    const list = document.createElement('section');
    list.className = 'items';
    list.setAttribute('aria-label', 'Selected items');

    items.forEach((item) => {
      const cartItem = document.createElement('cart-template');
      cartItem.product = item;
      list.append(cartItem);
    });
    layout.append(list, this.renderSummary(total));
    this.content.replaceChildren(layout);
  }

  renderEmptyState() {
    const emptyState = document.createElement('section');
    emptyState.className = 'empty';
    emptyState.setAttribute('aria-live', 'polite');

    const mark = document.createElement('div');
    mark.className = 'empty-mark';
    mark.setAttribute('aria-hidden', 'true');
    mark.textContent = '0';

    const title = document.createElement('h2');
    title.textContent = 'Your cart is empty';
    const message = document.createElement('p');
    message.textContent = 'Browse the store and find something you like.';
    const storeLink = document.createElement('a');
    storeLink.href = '/products';
    storeLink.textContent = 'Back to the store';

    emptyState.append(mark, title, message, storeLink);
    return emptyState;
  }

  renderSummary(total) {
    const summary = document.createElement('aside');
    summary.className = 'summary';
    summary.setAttribute('aria-label', 'Order summary');

    const title = document.createElement('h2');
    title.textContent = 'Order summary';
    const shippingLine = document.createElement('p');
    shippingLine.className = 'summary-line';
    const shippingLabel = document.createElement('span');
    shippingLabel.textContent = 'Shipping';
    const shippingValue = document.createElement('span');
    shippingValue.textContent = 'Calculated at checkout';
    shippingLine.append(shippingLabel, shippingValue);

    const totalLine = document.createElement('p');
    totalLine.className = 'summary-total';
    const totalLabel = document.createElement('span');
    totalLabel.textContent = 'Total';
    const totalValue = document.createElement('span');
    totalValue.textContent = formatPrice(total);
    totalLine.append(totalLabel, totalValue);

    const checkoutLink = document.createElement('a');
    checkoutLink.className = 'checkout';
    checkoutLink.href = '/checkout';
    checkoutLink.textContent = 'Checkout';

    const continueLink = document.createElement('a');
    continueLink.className = 'summary-link';
    continueLink.href = '/products';
    continueLink.textContent = 'Continue shopping';

    summary.append(title, shippingLine, totalLine, checkoutLink, continueLink);
    return summary;
  }

}

if (!customElements.get('cart-view')) {
  customElements.define('cart-view', CartView);
}

export function createCartPage(cartViewModel) {
  const cartView = document.createElement('cart-view');
  cartView.addEventListener('cart-action', (event) => {
    cartViewModel.handleAction(event.detail);
  });
  cartViewModel.state.subscribe((cart) => {
    cartView.cart = cart;
  });
  cartView.cart = cartViewModel.state.value;

  return cartView;
}
