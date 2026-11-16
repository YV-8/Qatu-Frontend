import { Observable } from '../core/observable.js';
import { productModel } from '../models/product-model.js';

/**
 * Estados posibles de la pantalla de detalle (FE-US-13).
 */
export const DETAIL_STATUS = Object.freeze({
  LOADING: 'loading',
  READY: 'ready',
  NOT_FOUND: 'notfound',
  ERROR: 'error',
});

/**
 * Normaliza la galería de imágenes del producto.
 *
 * El contrato expone `photo` (URI única); si el backend llega a enviar un
 * array `images`, se usa ese. Sin imagen: lista vacía (la vista muestra
 * un placeholder, nunca una foto inventada).
 *
 * @param {Object} product Producto del contrato.
 * @returns {string[]} URLs de imágenes en orden de galería.
 */
export function imagesOf(product) {
  if (Array.isArray(product?.images) && product.images.length > 0) {
    return product.images.filter((src) => typeof src === 'string' && src);
  }
  return typeof product?.photo === 'string' && product.photo ? [product.photo] : [];
}

/**
 * Crea el ViewModel de la vista de detalle de producto (FE-US-13).
 *
 * @param {Object} [options] Opciones inyectables (para tests/demo).
 * @param {Function} [options.getProduct] Implementación compatible con
 *   `productModel.getById`.
 * @returns {{state: Observable, load: Function}}
 */
export function createProductDetailVm({
  getProduct = productModel.getById,
  checkOwnProduct = productModel.isOwnProduct,
} = {}) {
  const state = new Observable({
    status: DETAIL_STATUS.LOADING,
    product: null,
    images: [],
    isOwnProduct: false,
    error: null,
  });

  let latestRequest = 0;
  let currentId = null;

  /**
   * Carga un producto por id.
   *
   * Traduce el `HTTP 404` del contrato al estado `notfound` (AC: pantalla
   * 404 cuando el producto no existe); cualquier otro fallo queda en
   * `error`.
   *
   * @param {string} productId Identificador del producto.
   * @returns {Promise<void>}
   */
  async function load(productId) {
    currentId = productId;
    const requestId = ++latestRequest;
    state.set({ ...state.value, status: DETAIL_STATUS.LOADING, isOwnProduct: false, error: null });
    try {
      const [product, isOwnProduct] = await Promise.all([
        getProduct(productId),
        Promise.resolve(checkOwnProduct?.(productId)).catch(() => false),
      ]);
      if (requestId !== latestRequest) return;
      state.set({
        status: DETAIL_STATUS.READY,
        product,
        images: imagesOf(product),
        isOwnProduct: Boolean(isOwnProduct),
        error: null,
      });
    } catch (error) {
      if (requestId !== latestRequest) return;
      const message = error?.message || 'Error desconocido';
      //const notFound = message === 'HTTP 404';
      const notFound = error?.status === 404;
      state.set({
        ...state.value,
        status: notFound ? DETAIL_STATUS.NOT_FOUND : DETAIL_STATUS.ERROR,
        product: null,
        images: [],
        isOwnProduct: false,
        error: notFound ? null : message,
      });
    }
  }

  return {
    state,
    load,
    /**
     * Reintenta la carga del último producto solicitado (botón "Reintentar").
     * @returns {Promise<void>|false} false si aún no hubo un id cargado.
     */
    retry: () => (currentId ? load(currentId) : false),
  };
}
