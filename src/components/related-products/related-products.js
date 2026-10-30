import './related-products.css';
import { createProductCard } from '../product-card/product-card.js';
import '../product-skeleton/product-skeleton.js';
import { RELATED_STATUS } from '../../viewmodels/related-products-vm.js';

/**
 * Sección "También te puede interesar" al final del detalle de producto.
 *
 * - Cargando: muestra esqueletos.
 * - Con resultados: grilla de tarjetas del catálogo (misma tarjeta, mismo "agregar al carrito").
 * - Vacío o error: la sección queda oculta.
 *
 * @param {HTMLElement} container Contenedor donde se agrega la sección (al final de la vista).
 * @param {{state: Observable}} vm ViewModel de sugerencias.
 * @param {{onAddToCart?: Function}} [options]
 * @returns {() => void} Función que desuscribe y quita la sección.
 */
export function renderRelatedProducts(container, vm, { onAddToCart } = {}) {
    const section = document.createElement('section');
    section.className = 'related';
    section.setAttribute('aria-labelledby', 'related-title');
    section.hidden = true;
    section.innerHTML = `
    <h2 class="related__title" id="related-title">También te puede interesar</h2>
    <div class="related__grid" data-grid></div>
  `;
    container.append(section);

    const grid = section.querySelector('[data-grid]');

    function render(state) {
        section.hidden = state.status === RELATED_STATUS.IDLE
            || state.status === RELATED_STATUS.EMPTY
            || state.status === RELATED_STATUS.ERROR;
        section.setAttribute('aria-busy', String(state.status === RELATED_STATUS.LOADING));

        if (state.status === RELATED_STATUS.LOADING) {
            grid.replaceChildren(
                ...Array.from({ length: 4 }, () => document.createElement('qatu-product-skeleton')),
            );
        } else if (state.status === RELATED_STATUS.READY) {
            grid.replaceChildren(
                ...state.products.map((product) => createProductCard(product, { onAddToCart })),
            );
        }
    }

    render(vm.state.value);
    const unsubscribe = vm.state.subscribe(render);

    return () => {
        unsubscribe();
        section.remove();
    };
}