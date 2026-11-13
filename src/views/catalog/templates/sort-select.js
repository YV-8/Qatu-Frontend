import sortSelectCss from './sort-select.css?inline';
import { shadowBaseSheet } from '../../../styles/shadow-base.js';
import { CATALOG_SORT_OPTIONS } from '../../../models/product-sort-options.js';

const sortSelectStyleSheet = new CSSStyleSheet();
sortSelectStyleSheet.replaceSync(sortSelectCss);

const ICON_CHEVRON = `
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor"
       stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M6 9l6 6 6-6"/>
  </svg>`;

const TEMPLATE = `
  <label class="sort-select">
    <span class="prefix"></span>
    <select></select>
    <span class="chevron">${ICON_CHEVRON}</span>
  </label>`;

class QatuSortSelect extends HTMLElement {
    static observedAttributes = ['label'];

    #prefix;
    #select;

    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.shadowRoot.adoptedStyleSheets = [shadowBaseSheet, sortSelectStyleSheet];
        this.shadowRoot.innerHTML = TEMPLATE;

        this.#prefix = this.shadowRoot.querySelector('.prefix');
        this.#select = this.shadowRoot.querySelector('select');

        this.#populateOptions();

        this.#select.addEventListener('change', () => {
            this.dispatchEvent(
                new CustomEvent('sort-change', {
                    detail: { value: this.#select.value },
                    bubbles: true,
                    composed: true,
                }),
            );
        });
    }

    #populateOptions() {
        this.#select.replaceChildren(
            ...CATALOG_SORT_OPTIONS.map(({ value, label }) => new Option(label, value)),
        );
    }

    attributeChangedCallback(name, _oldValue, newValue) {
        if (name === 'label') {
            this.#prefix.textContent = newValue ? `${newValue}:` : '';
        }
    }

    get value() {
        return this.#select.value;
    }

    set value(newValue) {
        this.#select.value = newValue;
    }
}

if (!customElements.get('qatu-sort-select')) {
    customElements.define('qatu-sort-select', QatuSortSelect);
}
