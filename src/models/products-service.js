import { http } from '../core/http-client.js';

/**
 * Opciones de ordenamiento soportadas por el contrato de listado de productos.
 */
export const SORT_OPTIONS = Object.freeze({
  NEWEST: 'newest',
  PRICE_ASC: 'price_asc',
  PRICE_DESC: 'price_desc',
  NAME_ASC: 'name_asc',
});

/**
 * Servicio de productos: capa de datos del catálogo.
 *
 * Concentra el contrato del backend (GET /products) para que si la API
 * cambia, el cambio ocurra en un solo archivo. Devuelve la estructura
 * paginada del contrato: { data: Product[], meta: { page, limit, total } }.
 */
export const productsService = {
  /**
   * Lista productos paginados del catálogo general.
   *
   * @param {Object} [options] Opciones de listado.
   * @param {string} [options.category] Filtro por id o slug de categoría.
   * @param {string} [options.q] Búsqueda por nombre o descripción.
   * @param {string} [options.sort] Orden (ver SORT_OPTIONS).
   * @param {number} [options.page] Página a obtener (base 1).
   * @param {number} [options.limit] Tamaño de página.
   * @returns {Promise<{data: Object[], meta: {page: number, limit: number, total: number}}>}
   *   Productos de la página y metadatos de paginación.
   * @throws {Error} `HTTP <status>` cuando el backend responde con error.
   */
  list({ category = '', q = '', sort = SORT_OPTIONS.NEWEST, page = 1, limit = 12 } = {}) {
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (q) params.set('q', q);
    params.set('sort', sort);
    params.set('page', String(page));
    params.set('limit', String(limit));
    return http.get(`/products?${params}`);
  },

  /**
   * Obtiene el detalle de un producto por su id (FE-US-13).
   *
   * @param {string} productId Identificador del producto (ej. "prd_01").
   * @returns {Promise<Object>} Producto completo del contrato
   *   { id, name, description, price, stock?, photo?, category, seller }.
   * @throws {Error} `HTTP 404` cuando el producto no existe.
   * @throws {Error} `HTTP <status>` para otros fallos del backend.
   */
  getById(productId) {
    return http.get(`/products/${encodeURIComponent(productId)}`);
  },

  addItem(product, quantity = 1) {
    const available = product.stock == null ? Infinity : Number(product.stock);
    const existingIndex = this.#items.findIndex((item) => item.id === product.id);

    const currentQty = existingIndex >= 0 ? this.#items[existingIndex].quantity : 0;
    const nextQuantity = currentQty + quantity;

    if (available <= 0 || nextQuantity > available) {
      return false;
    }

    if (existingIndex >= 0) {
      this.#items[existingIndex] = {
        ...this.#items[existingIndex],
        quantity: nextQuantity,
      };
    } else {
      this.#items.push(toCartItem(product, quantity));
    }

    return true;
  }
};
