import quantityStepperCss from './quantity-stepper.css?inline';
import { shadowBaseSheet } from '../../../styles/shadow-base.js';

const quantityStepperStyleSheet = new CSSStyleSheet();
quantityStepperStyleSheet.replaceSync(quantityStepperCss);

const svg = (paths) => `
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor"
       stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

const TEMPLATE = `
  <div class="stepper" role="group" aria-label="Quantity">
    <button type="button" class="step" data-step="-1" aria-label="Decrease quantity">
      ${svg('<path d="M5 12h14"/>')}
    </button>
    <output class="value" aria-live="polite">1</output>
    <button type="button" class="step" data-step="1" aria-label="Increase quantity">
      ${svg('<path d="M12 5v14M5 12h14"/>')}
    </button>
  </div>`;

class QatuQuantityStepper extends HTMLElement {
    static observedAttributes = ['min', 'max'];

    #value = 1;
    #minus;
    #plus;
    #output;

    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.shadowRoot.adoptedStyleSheets = [shadowBaseSheet, quantityStepperStyleSheet];
        this.shadowRoot.innerHTML = TEMPLATE;

        this.#minus = this.shadowRoot.querySelector('[data-step="-1"]');
        this.#plus = this.shadowRoot.querySelector('[data-step="1"]');
        this.#output = this.shadowRoot.querySelector('.value');

        this.shadowRoot.addEventListener('click', (event) => {
            const button = event.target.closest('[data-step]');
            if (button) this.#setValue(this.#value + Number(button.dataset.step), true);
        });

        this.#paint();
    }

    attributeChangedCallback() {
        this.#setValue(this.#value, false);   // vuelve a ajustar el valor a los nuevos límites
    }

    get min() {
        return Number(this.getAttribute('min')) || 1;
    }

    get max() {
        const raw = this.getAttribute('max');
        if (raw == null || raw === '') return Infinity;
        return Math.max(Number(raw) || 0, this.min);   // nunca menor que el mínimo
    }

    get value() {
        return this.#value;
    }

    set value(next) {
        this.#setValue(Number(next) || this.min, false);
    }

    #setValue(next, notify) {
        const clamped = Math.min(Math.max(next, this.min), this.max);
        const changed = clamped !== this.#value;
        this.#value = clamped;
        this.#paint();

        if (changed && notify) {
            this.dispatchEvent(
                new CustomEvent('quantity-change', {
                    detail: { value: this.#value },
                    bubbles: true,
                    composed: true,
                }),
            );
        }
    }

    #paint() {
        this.#output.textContent = String(this.#value);
        this.#minus.disabled = this.#value <= this.min;
        this.#plus.disabled = this.#value >= this.max;
    }
}

if (!customElements.get('qatu-quantity-stepper')) {
    customElements.define('qatu-quantity-stepper', QatuQuantityStepper);
}