import priceFilterCss from './price-filter.css?inline';
import { shadowBaseSheet } from '../../../styles/shadow-base.js';

const priceFilterStyleSheet = new CSSStyleSheet();
priceFilterStyleSheet.replaceSync(priceFilterCss);

const TEMPLATE = `
  <div class="filter">
    <button class="trigger" type="button" aria-haspopup="dialog" aria-expanded="false">
      <span class="prefix">Price:</span>
      <span class="selected">All</span>
      <span class="chevron" aria-hidden="true">⌄</span>
    </button>

    <form class="dropdown" role="dialog" aria-label="Filter by price" hidden novalidate>
      <div class="fields">
        <label>
          <span>Min price</span>
          <input name="minPrice" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0" />
        </label>
        <label>
          <span>Max price</span>
          <input name="maxPrice" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Any" />
        </label>
      </div>
      <p class="error" role="alert" hidden></p>
      <div class="actions">
        <button class="clear" type="button">Clear</button>
        <button class="apply" type="submit">Apply</button>
      </div>
    </form>
  </div>`;

function normalizePrice(value) {
  if (value === '' || value == null) return '';
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? String(number) : '';
}

function displayPrice(value) {
  const number = Number(value);
  return Number.isInteger(number) ? String(number) : number.toFixed(2);
}

class QatuPriceFilter extends HTMLElement {
  #trigger;
  #dropdown;
  #selected;
  #minInput;
  #maxInput;
  #error;
  #value = { minPrice: '', maxPrice: '' };
  #handleDocumentPointerDown = (event) => {
    if (!event.composedPath().includes(this)) this.#close();
  };

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.shadowRoot.adoptedStyleSheets = [shadowBaseSheet, priceFilterStyleSheet];
    this.shadowRoot.innerHTML = TEMPLATE;

    this.#trigger = this.shadowRoot.querySelector('.trigger');
    this.#dropdown = this.shadowRoot.querySelector('.dropdown');
    this.#selected = this.shadowRoot.querySelector('.selected');
    this.#minInput = this.shadowRoot.querySelector('[name="minPrice"]');
    this.#maxInput = this.shadowRoot.querySelector('[name="maxPrice"]');
    this.#error = this.shadowRoot.querySelector('.error');

    this.#trigger.addEventListener('click', () => this.#toggle());
    this.#dropdown.addEventListener('submit', (event) => {
      event.preventDefault();
      this.#apply();
    });
    this.shadowRoot.querySelector('.clear').addEventListener('click', () => {
      this.#minInput.value = '';
      this.#maxInput.value = '';
      this.#setError('');
      this.#commit({ minPrice: '', maxPrice: '' });
      this.#close();
      this.#trigger.focus();
    });
    this.#dropdown.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        this.#syncInputs();
        this.#setError('');
        this.#close();
        this.#trigger.focus();
      }
    });

    this.#renderLabel();
  }

  connectedCallback() {
    document.addEventListener('pointerdown', this.#handleDocumentPointerDown);
  }

  disconnectedCallback() {
    document.removeEventListener('pointerdown', this.#handleDocumentPointerDown);
  }

  set value(range) {
    this.#value = {
      minPrice: normalizePrice(range?.minPrice),
      maxPrice: normalizePrice(range?.maxPrice),
    };
    this.#syncInputs();
    this.#renderLabel();
  }

  get value() {
    return { ...this.#value };
  }

  clear() {
    this.value = { minPrice: '', maxPrice: '' };
    this.#setError('');
  }

  #apply() {
    const rawMin = this.#minInput.value.trim();
    const rawMax = this.#maxInput.value.trim();
    const minPrice = normalizePrice(rawMin);
    const maxPrice = normalizePrice(rawMax);

    if ((rawMin && minPrice === '') || (rawMax && maxPrice === '')) {
      this.#setError('Prices must be positive numbers.');
      return;
    }
    if (minPrice !== '' && maxPrice !== '' && Number(minPrice) > Number(maxPrice)) {
      this.#setError('Min price cannot be greater than max price.');
      return;
    }

    this.#setError('');
    this.#commit({ minPrice, maxPrice });
    this.#close();
    this.#trigger.focus();
  }

  #commit(range) {
    this.#value = range;
    this.#syncInputs();
    this.#renderLabel();
    this.dispatchEvent(new CustomEvent('price-change', {
      detail: { ...range },
      bubbles: true,
      composed: true,
    }));
  }

  #toggle() {
    if (this.#dropdown.hidden) {
      this.#syncInputs();
      this.#setError('');
      this.#dropdown.hidden = false;
      this.#trigger.setAttribute('aria-expanded', 'true');
      this.#minInput.focus();
      return;
    }
    this.#close();
  }

  #close() {
    this.#dropdown.hidden = true;
    this.#trigger.setAttribute('aria-expanded', 'false');
  }

  #syncInputs() {
    this.#minInput.value = this.#value.minPrice;
    this.#maxInput.value = this.#value.maxPrice;
  }

  #renderLabel() {
    const { minPrice, maxPrice } = this.#value;
    if (minPrice !== '' && maxPrice !== '') {
      this.#selected.textContent = `$${displayPrice(minPrice)}–$${displayPrice(maxPrice)}`;
    } else if (minPrice !== '') {
      this.#selected.textContent = `From $${displayPrice(minPrice)}`;
    } else if (maxPrice !== '') {
      this.#selected.textContent = `Up to $${displayPrice(maxPrice)}`;
    } else {
      this.#selected.textContent = 'All';
    }
  }

  #setError(message) {
    this.#error.textContent = message;
    this.#error.hidden = !message;
  }
}

if (!customElements.get('qatu-price-filter')) {
  customElements.define('qatu-price-filter', QatuPriceFilter);
}
