import searchBoxCss from './search-box.css?inline';
import { shadowBaseSheet } from '../../styles/shadow-base.js';

const searchBoxStyleSheet = new CSSStyleSheet();
searchBoxStyleSheet.replaceSync(searchBoxCss);

const DEFAULT_PLACEHOLDER = 'Search products...';
const DEBOUNCE_MS = 250;

const ICON_SEARCH = `
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
       stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>
  </svg>`;

// Fixed template (no user data inside), so innerHTML is safe here
const TEMPLATE = `
  <div class="search">
    <span class="icon">${ICON_SEARCH}</span>
    <input type="search" autocomplete="off" aria-label="Search products" />
  </div>`;

class QatuSearchBox extends HTMLElement {
    static observedAttributes = ['placeholder'];

    #input;
    #timer;

    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.shadowRoot.adoptedStyleSheets = [shadowBaseSheet, searchBoxStyleSheet];
        this.shadowRoot.innerHTML = TEMPLATE;

        this.#input = this.shadowRoot.querySelector('input');
        this.#input.placeholder = DEFAULT_PLACEHOLDER;

        this.#input.addEventListener('input', () => this.#scheduleEmit());
        this.#input.addEventListener('keydown', (event) => {
            if (event.key === 'Enter') {
                clearTimeout(this.#timer);
                this.#emit();
            }
        });
    }

    attributeChangedCallback(name, _oldValue, newValue) {
        if (name === 'placeholder') {
            this.#input.placeholder = newValue ?? DEFAULT_PLACEHOLDER;
        }
    }

    disconnectedCallback() {
        clearTimeout(this.#timer);
    }

    get value() {
        return this.#input.value;
    }

    set value(text) {
        this.#input.value = text ?? '';
    }

    #scheduleEmit() {
        clearTimeout(this.#timer);
        this.#timer = setTimeout(() => this.#emit(), DEBOUNCE_MS);
    }

    #emit() {
        this.dispatchEvent(
            new CustomEvent('search-change', {
                detail: { value: this.#input.value.trim() },
                bubbles: true,
                composed: true,
            }),
        );
    }
}

if (!customElements.get('qatu-search-box')) {
    customElements.define('qatu-search-box', QatuSearchBox);
}