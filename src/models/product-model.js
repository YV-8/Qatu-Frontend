import { productsService } from './products-service.js';

/**
 * Modelo de productos usado por el ViewModel.
 *
 * Delega en `productsService`, que habla con el backend. Se mantiene como
 * capa intermedia para que el ViewModel y los componentes no cambien si más
 * adelante el modelo agrega caché, validaciones o transformaciones.
 */
export const productModel = {
  /** Devuelve todas las categorías del catálogo. */
  async listCategories() {
    return [
      { value: '1', label: 'Alimentos' },
      { value: '2', label: 'Artesanías' },
      { value: '3', label: 'Textiles' },
    ];
  },

  /**
   * Lista una página de productos del catálogo.
   *
   * @param {{page?: number, limit?: number, category?: string, q?: string, sort?: string, minPrice?: string|number, maxPrice?: string|number}} options Opciones de listado.
   * @returns {Promise<{data: Object[], meta: {page: number, limit: number, total: number, totalPages: number}}>} Página del catálogo.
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
};