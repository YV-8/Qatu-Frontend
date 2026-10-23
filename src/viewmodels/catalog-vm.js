import { Observable } from '../core/observable.js';
import { productsService } from '../services/products-service.js';

/**
 * Estados posibles del catálogo (AC: loading, error y empty).
 */
export const CATALOG_STATUS = Object.freeze({
  LOADING: 'loading',
  READY: 'ready',
  EMPTY: 'empty',
  ERROR: 'error',
});

/**
 * Crea el ViewModel del catálogo de productos (FE-US-12).
 *
 * Encapsula el estado de la pantalla y la lógica de paginación; no conoce
 * el DOM. La vista se suscribe a `state` y re-renderiza ante cada cambio.
 *
 * @param {Object} [options] Opciones inyectables (para tests/demo).
 * @param {Function} [options.listProducts] Implementación de listado
 *   compatible con `productsService.list` (por defecto, el service real).
 * @param {number} [options.limit] Tamaño de página por defecto.
 * @returns {{state: Observable, load: Function, goToPage: Function, retry: Function}}
 */
export function createCatalogVm({ listProducts = productsService.list, limit = 12 } = {}) {
  const state = new Observable({
    status: CATALOG_STATUS.LOADING,
    products: [],
    meta: { page: 1, limit, total: 0, totalPages: 1 },
    error: null,
  });

  // Correlación de peticiones: evita que una respuesta vieja pise a la nueva.
  let latestRequest = 0;

  /**
   * Normaliza los metadatos del contrato { page, limit, total } y agrega
   * totalPages calculado.
   */
  function normalizeMeta(meta, requestedPage) {
    const safe = meta && typeof meta === 'object' ? meta : {};
    const total = Number(safe.total) || 0;
    const pageSize = Number(safe.limit) || limit;
    const page = Number(safe.page) || requestedPage;
    return { page, limit: pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
  }

  /**
   * Carga una página del catálogo, dejando el estado en loading mientras
   * espera y en ready/empty/error según el resultado.
   *
   * @param {number} [page] Página a cargar (base 1).
   * @returns {Promise<void>} Se resuelve cuando el estado quedó actualizado.
   */
  async function load(page = 1) {
    const requestId = ++latestRequest;
    state.set({ ...state.value, status: CATALOG_STATUS.LOADING, error: null });
    try {
      const response = await listProducts({ page, limit });
      if (requestId !== latestRequest) return; // respuesta obsoleta
      const products = Array.isArray(response?.data) ? response.data : [];
      state.set({
        status: products.length ? CATALOG_STATUS.READY : CATALOG_STATUS.EMPTY,
        products,
        meta: normalizeMeta(response?.meta, page),
        error: null,
      });
    } catch (error) {
      if (requestId !== latestRequest) return;
      state.set({
        ...state.value,
        status: CATALOG_STATUS.ERROR,
        products: [],
        error: error?.message || 'Error desconocido',
      });
    }
  }

  return {
    state,
    load,
    /**
     * Navega a una página del catálogo.
     * @param {number} page Página destino (base 1).
     * @returns {Promise<void>}
     */
    goToPage: (page) => load(page),
    /**
     * Reintenta la carga de la página actual (botón "Reintentar").
     * @returns {Promise<void>}
     */
    retry: () => load(state.value.meta.page || 1),
  };
}
