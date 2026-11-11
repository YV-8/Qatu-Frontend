import filterSelectCss from './filter-select.css?inline';
import { shadowBaseSheet } from '../../../styles/shadow-base.js';

const filterSelectStyleSheet = new CSSStyleSheet();
filterSelectStyleSheet.replaceSync(filterSelectCss);

const ALL_LABEL = 'All';

const ICON_CHEVRON = `
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor"
       stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M6 9l6 6 6-6"/>
  </svg>`;

const TEMPLATE = `
  <label class="filter">
    <span class="prefix"></span>
    <select></select>
    <span class="chevron">${ICON_CHEVRON}</span>
  </label>`;

class QatuFilterSelect extends HTMLElement {
    static observedAttributes = ['label'];

    #prefix;
    #select;

    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.shadowRoot.adoptedStyleSheets = [shadowBaseSheet, filterSelectStyleSheet];
        this.shadowRoot.innerHTML = TEMPLATE;

        this.#prefix = this.shadowRoot.querySelector('.prefix');
        this.#select = this.shadowRoot.querySelector('select');

        this.options = [];

        this.#select.addEventListener('change', () => {
            this.dispatchEvent(
                new CustomEvent('filter-change', {
                    detail: { value: this.#select.value },
                    bubbles: true,
                    composed: true,
                }),
            );
        });
    }

    attributeChangedCallback(name, _oldValue, newValue) {
        if (name === 'label') {
            this.#prefix.textContent = newValue ? `${newValue}:` : '';
        }
    }

    /** Accepts ['Textiles', 'Ceramics'] or [{ value: 'a', label: 'A' }] */
    set options(list) {
        const current = this.#select.value;
        const items = (Array.isArray(list) ? list : []).map((option) =>
            typeof option === 'string' ? { value: option, label: option } : option,
        );

        this.#select.replaceChildren(
            new Option(ALL_LABEL, ''),
            ...items.map(({ value, label }) => new Option(label, value)),
        );

        const stillExists = items.some((item) => item.value === current);
        this.#select.value = stillExists ? current : '';
    }

    get value() {
        return this.#select.value;
    }

    set value(newValue) {
        this.#select.value = newValue ?? '';
    }
}

if (!customElements.get('qatu-filter-select')) {
    customElements.define('qatu-filter-select', QatuFilterSelect);
}