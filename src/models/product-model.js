import { productsService } from './products-service.js';

/**
 * Modelo de productos usado por el ViewModel.
 *
 * Delega en `productsService`, que habla con el backend. Se mantiene como
 * capa intermedia para que el ViewModel y los componentes no cambien si más
 * adelante el modelo agrega caché, validaciones o transformaciones.
 */
export const productModel = {
  /**
   * Devuelve todas las categorías del catálogo, sin depender de la página actual.
   *
   * TODO(backend): el API todavía no expone `GET /api/v1/categories`. Mientras
   * tanto devuelve [] y el ViewModel arma las opciones con los productos que ya
   * cargó (mergeOptions), así que el filtro solo ofrece categorías de la página actual.
   *
   * @returns {Promise<{value: string, label: string}[]>}
   */
  async listCategories() {
    return productsService.listCategories().catch(() => []);
  },

  /**
   * Lista una página de productos del catálogo.
   *
   * @param {{page?: number, limit?: number, category?: string, q?: string}} options Opciones de listado.
   * @returns {Promise<{data: Object[], meta: {page: number, limit: number, total: number}}>} Página del catálogo.
   */
  list: (options) => productsService.list(options),

  /**
   * Obtiene el producto que alimenta la pantalla de detalle.
   *
   * @param {string} productId Identificador incluido en la ruta.
   * @returns {Promise<Object>} Producto completo.
   * @throws {Error} `HTTP 404` cuando el producto no existe.
   */
  getById: (productId) => productsService.getById(productId),

  /**
   * Productos sugeridos para la pantalla de detalle: de la misma categoría
   * del producto, sin incluir el producto actual.
   *
   * Si el producto tiene varias categorías, se consultan una por una (en orden)
   * hasta completar `limit`, sin repetir productos.
   *
   * @param {Object} product Producto que se está viendo (con `id` y `category`).
   * @param {{limit?: number}} [options] Cantidad máxima de sugerencias.
   * @returns {Promise<Object[]>} Productos sugeridos (puede ser una lista vacía).
   */
  async listRelated(product, { limit = 4 } = {}) {
    const raw = Array.isArray(product?.category) ? product.category : [product?.category];
    const categoryIds = raw
      .map((category) => category?.id)
      .filter((id) => id != null)
      .map(String);

    const related = new Map();
    for (const categoryId of categoryIds) {
      if (related.size >= limit) break;
      // limit + 1: puede venir el propio producto y hay que descartarlo
      const { data } = await productsService.list({ category: categoryId, page: 1, limit: limit + 1 });
      for (const item of data) {
        if (item.id !== product.id && !related.has(item.id)) related.set(item.id, item);
      }
    }
    return [...related.values()].slice(0, limit);
  },
};