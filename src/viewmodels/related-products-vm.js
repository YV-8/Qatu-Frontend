import { Observable } from '../core/observable.js';
import { productModel } from '../models/product-model.js';

export const RELATED_STATUS = Object.freeze({
    IDLE: 'idle',
    LOADING: 'loading',
    READY: 'ready',
    EMPTY: 'empty',
    ERROR: 'error',
});

/**
 * ViewModel de los productos sugeridos del detalle.
 *
 * Es independiente del ViewModel del detalle: si las sugerencias fallan o
 * tardan, el producto principal no se ve afectado.
 *
 * @param {Object} [options]
 * @param {Function} [options.listRelated] Fuente de sugerencias (inyectable para tests).
 * @param {number} [options.limit] Máximo de sugerencias.
 * @returns {{state: Observable, load: Function}}
 */
export function createRelatedProductsVm({ listRelated = productModel.listRelated, limit = 4 } = {}) {
    const state = new Observable({ status: RELATED_STATUS.IDLE, products: [] });
    let latestRequest = 0; // descarta respuestas viejas si el usuario cambia de producto

    /**
     * Carga las sugerencias de un producto.
     * @param {Object} product Producto que se está viendo.
     * @returns {Promise<void>}
     */
    async function load(product) {
        const requestId = ++latestRequest;
        state.set({ status: RELATED_STATUS.LOADING, products: [] });
        try {
            const products = await listRelated(product, { limit });
            if (requestId !== latestRequest) return;
            state.set({
                status: products.length ? RELATED_STATUS.READY : RELATED_STATUS.EMPTY,
                products,
            });
        } catch {
            if (requestId !== latestRequest) return;
            // Las sugerencias son secundarias: si fallan, la sección simplemente no aparece.
            state.set({ status: RELATED_STATUS.ERROR, products: [] });
        }
    }

    return { state, load };
}