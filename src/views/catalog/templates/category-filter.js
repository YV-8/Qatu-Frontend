import categoryFilterCss from './category-filter.css?inline';
import { shadowBaseSheet } from '../../../styles/shadow-base.js';

const categoryFilterStyleSheet = new CSSStyleSheet();
categoryFilterStyleSheet.replaceSync(categoryFilterCss);

const ICON_SEARCH = `
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
       stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>
  </svg>`;

const TEMPLATE = `
  <div class="filter">
    <button class="trigger" type="button" aria-haspopup="listbox" aria-expanded="false">
      <span class="prefix">Category:</span>
      <span class="selected">All</span>
      <span class="chevron" aria-hidden="true">⌄</span>
    </button>

    <div class="dropdown" hidden>
      <label class="search">
        <span class="sr-only">Buscar categoría</span>
        <span class="search__icon">${ICON_SEARCH}</span>
        <input type="search" placeholder="Buscar categoría" autocomplete="off" />
      </label>

      <div class="category-options" role="listbox" aria-label="Categorías">
        <div class="all-option"></div>
        <div class="category-list"></div>
        <p class="empty" role="status" hidden>No se encontraron categorías.</p>
      </div>
    </div>
  </div>`;

function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('es')
    .trim();
}

class QatuCategoryFilter extends HTMLElement {
  #categories = [];
  #value = '';
  #trigger;
  #dropdown;
  #selected;
  #searchInput;
  #options;
  #allOption;
  #list;
  #empty;
  #handleDocumentPointerDown = (event) => {
    if (!event.composedPath().includes(this)) this.#close();
  };

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.shadowRoot.adoptedStyleSheets = [shadowBaseSheet, categoryFilterStyleSheet];
    this.shadowRoot.innerHTML = TEMPLATE;

    this.#trigger = this.shadowRoot.querySelector('.trigger');
    this.#dropdown = this.shadowRoot.querySelector('.dropdown');
    this.#selected = this.shadowRoot.querySelector('.selected');
    this.#searchInput = this.shadowRoot.querySelector('input');
    this.#options = this.shadowRoot.querySelector('.category-options');
    this.#allOption = this.shadowRoot.querySelector('.all-option');
    this.#list = this.shadowRoot.querySelector('.category-list');
    this.#empty = this.shadowRoot.querySelector('.empty');

    this.#trigger.addEventListener('click', () => this.#toggle());
    this.#searchInput.addEventListener('input', () => this.#render());
    this.#searchInput.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        this.#close();
        this.#trigger.focus();
      }
    });
    this.#options.addEventListener('click', (event) => {
      const option = event.target.closest('[role="option"]');
      if (!option) return;
      this.#value = option.dataset.value ?? '';
      this.#render();
      this.#close();
      this.#trigger.focus();
      this.dispatchEvent(new CustomEvent('category-change', {
        detail: { value: this.#value },
        bubbles: true,
        composed: true,
      }));
    });

    this.#render();
  }

  connectedCallback() {
    document.addEventListener('pointerdown', this.#handleDocumentPointerDown);
  }

  disconnectedCallback() {
    document.removeEventListener('pointerdown', this.#handleDocumentPointerDown);
  }

  set options(list) {
    this.#categories = (Array.isArray(list) ? list : [])
      .map((option) => typeof option === 'string'
        ? { value: option, label: option }
        : { value: String(option?.value ?? ''), label: String(option?.label ?? '') })
      .filter(({ value, label }) => value && label);
    this.#render();
  }

  get options() {
    return [...this.#categories];
  }

  set value(nextValue) {
    this.#value = String(nextValue ?? '');
    this.#render();
  }

  get value() {
    return this.#value;
  }

  clearSearch() {
    this.#searchInput.value = '';
    this.#render();
  }

  #createOption({ value, label }) {
    const option = document.createElement('button');
    option.type = 'button';
    option.className = 'category-option';
    option.setAttribute('role', 'option');
    option.setAttribute('aria-selected', String(value === this.#value));
    option.dataset.value = value;
    option.textContent = label;
    return option;
  }

  #toggle() {
    if (this.#dropdown.hidden) {
      this.#dropdown.hidden = false;
      this.#trigger.setAttribute('aria-expanded', 'true');
      this.#searchInput.focus();
      return;
    }
    this.#close();
  }

  #close() {
    this.#dropdown.hidden = true;
    this.#trigger.setAttribute('aria-expanded', 'false');
  }

  #render() {
    const query = normalizeText(this.#searchInput?.value);
    const visibleCategories = query
      ? this.#categories.filter(({ label }) => normalizeText(label).includes(query))
      : this.#categories;

    this.#allOption.replaceChildren(this.#createOption({
      value: '',
      label: 'Todas las categorías',
    }));
    this.#list.replaceChildren(
      ...visibleCategories.map((option) => this.#createOption(option)),
    );
    this.#list.hidden = visibleCategories.length === 0;
    this.#empty.hidden = visibleCategories.length !== 0;
    this.#selected.textContent = this.#categories.find(({ value }) => value === this.#value)?.label
      ?? 'All';
  }
}

if (!customElements.get('qatu-category-filter')) {
  customElements.define('qatu-category-filter', QatuCategoryFilter);
}
