import searchBoxCss from './search-box.css?inline';
import { shadowBaseSheet } from '../../../styles/shadow-base.js';
import { validateSearch, isSearchRejected, SEARCH_MAX_LENGTH, } from '../../../utils/search-query.js';

const searchBoxStyleSheet = new CSSStyleSheet();
searchBoxStyleSheet.replaceSync(searchBoxCss);

const DEFAULT_PLACEHOLDER = 'Search products...';
const DEBOUNCE_MS = 250;

const ICON_SEARCH = `
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
       stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>
  </svg>`;

const TEMPLATE = `
  <div class="search">
        <div class="field">
            <span class="icon">${ICON_SEARCH}</span>
            <input type="search" autocomplete="off" maxlength="${SEARCH_MAX_LENGTH}"
                         aria-label="Search products" aria-describedby="hint" />
        </div>
    <p class="hint" id="hint" role="status" hidden></p>
  </div>`;

/**
 * <qatu-search-box>: text search input.
 *
 * Behavior:
 *  - Live search: emits after the user stops typing for DEBOUNCE_MS.
 *  - Enter emits immediately.
 *  - Validates the text (min 2, max 100 chars). When invalid it shows a hint
 *    and emits nothing, so the current results stay on screen.
 *  - An empty text is valid and means "clear the search".
 *
 * Event: `search-change` (bubbles + composed, so it crosses shadow DOM).
 *   event.detail.value -> the trimmed, validated text ('' to clear).
 *
 * WHERE IT GOES (see the documented block in the navbar and catalog view):
 *   - The element lives in the header (navbar).
 *   - Whoever owns the results listens to `search-change` (catalog view).
 */
class QatuSearchBox extends HTMLElement {
    static observedAttributes = ['placeholder'];

    #input;
    #hint;
    #timer;

    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.shadowRoot.adoptedStyleSheets = [shadowBaseSheet, searchBoxStyleSheet];
        this.shadowRoot.innerHTML = TEMPLATE;

        this.#input = this.shadowRoot.querySelector('input');
        this.#hint = this.shadowRoot.querySelector('.hint');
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
        this.#hideHint();
    }

    #scheduleEmit() {
        clearTimeout(this.#timer);
        this.#timer = setTimeout(() => this.#emit(), DEBOUNCE_MS);
    }

    #emit() {
        const result = validateSearch(this.#input.value);

        if (isSearchRejected(result)) {
            this.#showHint(result.message);
            return;
        }

        this.#hideHint();
        this.dispatchEvent(
            new CustomEvent('search-change', {
                detail: { value: result.query },
                bubbles: true,
                composed: true,
            }),
        );
    }

    #showHint(message) {
        this.#hint.textContent = message;
        this.#hint.hidden = false;
        this.#input.setAttribute('aria-invalid', 'true');
    }

    #hideHint() {
        this.#hint.textContent = '';
        this.#hint.hidden = true;
        this.#input.removeAttribute('aria-invalid');
    }
}

if (!customElements.get('qatu-search-box')) {
    customElements.define('qatu-search-box', QatuSearchBox);
}