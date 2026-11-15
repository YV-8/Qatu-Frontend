import { productsService } from './products-service.js';
import { http } from '../core/http-client.js';
import { session } from '../viewmodels/session-store.js';
import { USER_ROLES } from '../config/roles.js';

const EMPTY_OWN_STATE = Object.freeze({
  key: '',
  ownIds: new Set(),
  publishedOwnCount: 0,
});

let cachedOwnState = EMPTY_OWN_STATE;
let pendingOwnRequest = null;

export function getActiveSellerKey() {
  const user = session.user.value;
  if (user?.role !== USER_ROLES.SELLER) return '';
  return String(user.externalId ?? user.id ?? 'seller');
}

export function invalidateOwnProductsCache() {
  cachedOwnState = EMPTY_OWN_STATE;
  pendingOwnRequest = null;
}

if (typeof window !== 'undefined') {
  window.addEventListener?.('seller:products-changed', invalidateOwnProductsCache);
}
session.user.subscribe(() => {
  if (cachedOwnState.key && cachedOwnState.key !== getActiveSellerKey()) {
    invalidateOwnProductsCache();
  }
});

async function fetchSellerOwnProductState(sellerKey) {
  const ownIds = new Set();
  let publishedOwnCount = 0;
  try {
    let data = await http.get('/seller/products', {
      params: { '$select': 'ProductId,Status' },
    });
    while (data) {
      const pageItems = Array.isArray(data)
        ? data
        : (Array.isArray(data?.items)
          ? data.items
          : (Array.isArray(data?.value) ? data.value : []));
      for (const item of pageItems) {
        const id = item?.productId ?? item?.ProductId ?? item?.id ?? item?.Id;
        if (id != null) {
          ownIds.add(String(id));
          if (String(item?.status ?? item?.Status ?? '').toLowerCase() === 'published') {
            publishedOwnCount += 1;
          }
        }
      }
      const nextLink = Array.isArray(data) ? null : (data['@odata.nextLink'] ?? data.nextLink);
      if (!nextLink) break;
      data = await http.get(nextLink);
    }
  } catch (error) {
    if (error?.status === 403 || error?.status === 404) {
      // Usuario Seller sin SellerProfile aprobado en BD: cacheamos estado vacío para esta sesión
      // y evitamos repetir peticiones 403 en cada filtro o recarga del catálogo.
      return { key: sellerKey, ownIds: new Set(), publishedOwnCount: 0 };
    }
    // Si /seller/products falla momentáneamente no bloqueamos el catálogo público
    return EMPTY_OWN_STATE;
  }
  return { key: sellerKey, ownIds, publishedOwnCount };
}

async function getSellerOwnProductState() {
  const sellerKey = getActiveSellerKey();
  if (!sellerKey) return EMPTY_OWN_STATE;
  if (cachedOwnState.key === sellerKey) return cachedOwnState;
  if (pendingOwnRequest?.key === sellerKey) return pendingOwnRequest.promise;

  const promise = fetchSellerOwnProductState(sellerKey).then((result) => {
    if (result.key === sellerKey) cachedOwnState = result;
    if (pendingOwnRequest?.key === sellerKey) pendingOwnRequest = null;
    return result;
  });
  pendingOwnRequest = { key: sellerKey, promise };
  return promise;
}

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
   * @returns {Promise<{value: string, label: string}[]>}
   */
  async listCategories() {
    return productsService.listCategories().catch(() => []);
  },

  async isOwnProduct(productId) {
    if (productId == null) return false;
    const { ownIds } = await getSellerOwnProductState();
    return ownIds.has(String(productId));
  },

  isOwnProductSync(productId) {
    if (productId == null || !getActiveSellerKey()) return false;
    return cachedOwnState.ownIds.has(String(productId));
  },

  /**
   * Lista una página de productos del catálogo, excluyendo los productos
   * propios cuando quien navega es vendedor.
   *
   * @param {{page?: number, limit?: number, category?: string, q?: string}} options Opciones de listado.
   * @returns {Promise<{data: Object[], meta: {page: number, limit: number, total: number}}>} Página del catálogo.
   */
  async list(options = {}) {
    const { ownIds, publishedOwnCount } = await getSellerOwnProductState();
    if (ownIds.size === 0) {
      return productsService.list(options);
    }

    const page = Number(options?.page) > 0 ? Number(options.page) : 1;
    const limit = Number(options?.limit) > 0 ? Number(options.limit) : 12;
    const targetCount = page * limit;
    const fetchLimit = Math.min(100, Math.max(limit * 2, 24));
    const collected = [];
    let backendPage = 1;
    let rawTotal = 0;

    while (collected.length < targetCount) {
      const response = await productsService.list({
        ...options,
        page: backendPage,
        limit: fetchLimit,
      });
      const batch = Array.isArray(response?.data) ? response.data : [];
      rawTotal = Number(response?.meta?.total) || rawTotal;
      for (const item of batch) {
        if (!ownIds.has(String(item.id))) collected.push(item);
      }
      if (batch.length < fetchLimit || backendPage * fetchLimit >= rawTotal) break;
      backendPage += 1;
    }

    const start = (page - 1) * limit;
    return {
      data: collected.slice(start, start + limit),
      meta: {
        page,
        limit,
        total: Math.max(collected.length, rawTotal - publishedOwnCount),
      },
    };
  },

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
   * del producto, sin incluir el producto actual ni productos propios del vendedor.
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

    const { ownIds } = await getSellerOwnProductState();
    const related = new Map();
    for (const categoryId of categoryIds) {
      if (related.size >= limit) break;
      // limit + 1 + ownIds.size: pueden venir el propio producto u otros propios del vendedor
      const { data } = await productsService.list({
        category: categoryId,
        page: 1,
        limit: Math.min(50, limit + 1 + ownIds.size),
      });
      for (const item of data) {
        if (item.id !== product.id && !ownIds.has(String(item.id)) && !related.has(item.id)) {
          related.set(item.id, item);
        }
      }
    }
    return [...related.values()].slice(0, limit);
  },
};