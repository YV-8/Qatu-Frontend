import addToCartCss from './add-to-cart-button.css?inline';
import { shadowBaseSheet } from '../../../styles/shadow-base.js';

const addToCartStyleSheet = new CSSStyleSheet();
addToCartStyleSheet.replaceSync(addToCartCss);

const LABEL = 'Add to cart';
const LABEL_ADDED = 'Added';
const ADDED_FEEDBACK_MS = 1500;

const svg = (paths) => `
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
       stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

const ICON_CART = svg('<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/>');
const ICON_CHECK = svg('<path d="M5 12l5 5L20 7"/>');

// Plantilla fija (sin datos del usuario), por eso es seguro usar innerHTML
const TEMPLATE = `
  <button type="button" class="btn">
    <span class="icon"></span>
    <span class="text" aria-live="polite"></span>
  </button>`;

class QatuAddToCartButton extends HTMLElement {
    static observedAttributes = ['disabled'];

    #button;
    #icon;
    #text;
    #timer;

    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.shadowRoot.adoptedStyleSheets = [shadowBaseSheet, addToCartStyleSheet];
        this.shadowRoot.innerHTML = TEMPLATE;

        this.#button = this.shadowRoot.querySelector('.btn');
        this.#icon = this.shadowRoot.querySelector('.icon');
        this.#text = this.shadowRoot.querySelector('.text');
        this.#paint(false);

        this.#button.addEventListener('click', () => {
            this.dispatchEvent(new CustomEvent('add-to-cart', { bubbles: true, composed: true }));
        });
    }

    attributeChangedCallback(name) {
        if (name === 'disabled') this.#button.disabled = this.hasAttribute('disabled');
    }

    disconnectedCallback() {
        clearTimeout(this.#timer);
    }

    get disabled() {
        return this.hasAttribute('disabled');
    }

    set disabled(value) {
        this.toggleAttribute('disabled', Boolean(value));
    }

    /** Muestra "Added ✓" un momento. Lo llama quien recibió el evento si todo salió bien. */
    showAdded() {
        clearTimeout(this.#timer);
        this.#paint(true);
        this.#timer = setTimeout(() => this.#paint(false), ADDED_FEEDBACK_MS);
    }

    #paint(added) {
        this.#icon.innerHTML = added ? ICON_CHECK : ICON_CART;
        this.#text.textContent = added ? LABEL_ADDED : LABEL;
        this.#button.classList.toggle('is-added', added);
    }
}

if (!customElements.get('qatu-add-to-cart')) {
    customElements.define('qatu-add-to-cart', QatuAddToCartButton);
}