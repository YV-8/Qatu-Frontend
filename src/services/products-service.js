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
};
