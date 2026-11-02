import { http } from '../core/http-client.js';

// SORT_OPTIONS vive en product-sort-options.js. Se reexporta para no romper
// a quien todavía lo importe desde este archivo.
export { CATALOG_SORT_OPTIONS, SORT_OPTIONS } from './product-sort-options.js';

const API_PREFIX = '';

// Imagen de respaldo cuando el producto no trae foto.
const FALLBACK_PHOTO =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420">' +
    '<rect width="100%" height="100%" fill="#eceff3"/></svg>',
  );

/**
 * Convierte la lista de categorías del backend a la forma que usa la UI:
 * una sola categoría -> objeto, varias -> arreglo, ninguna -> null.
 *
 * @param {{categoryId: number, name: string}[]} [list] Categorías del backend.
 * @returns {{id: string, name: string}|{id: string, name: string}[]|null}
 */
function toCategories(list = []) {
  const categories = list.map((item) => ({ id: String(item.categoryId), name: item.name }));
  if (categories.length === 0) return null;
  return categories.length === 1 ? categories[0] : categories;
}

/**
 * Convierte un ítem del listado del backend al producto que usa la UI.
 * Backend: { productId, name, description, price, stockQuantity,
 *            mainImageUrl, tags[{categoryId, name}], averageRating, ratingCount }
 */
function toProduct(item) {
  return {
    id: String(item.productId),
    name: item.name,
    description: item.description,
    price: item.price,
    stock: item.stockQuantity,
    photo: item.mainImageUrl ?? FALLBACK_PHOTO,
    categoryId: item.tags?.[0] ? String(item.tags[0].categoryId) : null,
    category: toCategories(item.tags),
    rating: item.averageRating,
    ratingCount: item.ratingCount,
  };
}

/**
 * Convierte el detalle del backend (ProductDetailsDto) al producto de la UI.
 * Supuesto a verificar en la pantalla de detalle: `seller` como { id, name }.
 */
function toProductDetail(item) {
  const images = (item.images ?? []).map((image) => image.url);
  return {
    id: String(item.productId),
    name: item.name,
    description: item.description,
    price: item.price,
    stock: item.stockQuantity,
    photo: images[0] ?? FALLBACK_PHOTO,
    images: images.length ? images : [FALLBACK_PHOTO],
    categoryId: item.categories?.[0] ? String(item.categories[0].categoryId) : null,
    category: toCategories(item.categories),
    seller: item.seller ? { id: item.seller.sellerId, name: item.seller.displayName } : null,
    rating: item.averageRating,
    ratingCount: item.ratingCount,
    additionalInfo: item.additionalInfo ?? {},
  };
}

/**
 * Servicio de productos: capa de datos del catálogo.
 *
 * Concentra el contrato del backend (GET /api/v1/products) para que si la API
 * cambia, el cambio ocurra en un solo archivo. Devuelve la estructura
 * paginada que usa la UI: { data: Product[], meta: { page, limit, total } }.
 */
export const productsService = {
  /**
   * Lista productos paginados del catálogo general.
   *
   * El backend hoy soporta: categoría, texto (`q`), página y tamaño de página.
   * `sort`, `minPrice` y `maxPrice` se aceptan pero todavía se ignoran.
   *
   * @param {Object} [options] Opciones de listado.
   * @param {string} [options.category] Id numérico de la categoría.
   * @param {string} [options.q] Búsqueda por nombre o descripción (2 a 100 caracteres).
   * @param {number} [options.page] Página a obtener (base 1).
   * @param {number} [options.limit] Tamaño de página.
   * @returns {Promise<{data: Object[], meta: {page: number, limit: number, total: number}}>}
   *   Productos de la página y metadatos de paginación.
   * @throws {Error} `HTTP <status>` cuando el backend responde con error.
   */
  async list({ category = '', q = '', page = 1, limit = 12, sort = '', minPrice = '', maxPrice = '' } = {}) {
    const params = new URLSearchParams();
    if (category) params.set('categoryId', category);
    if (q) params.set('q', q);
    if (sort) params.set('sort', sort);
    if (minPrice !== '') params.set('minPrice', String(minPrice));
    if (maxPrice !== '') params.set('maxPrice', String(maxPrice));
    params.set('page', String(page));
    params.set('pageSize', String(limit));

    const body = await http.get(`${API_PREFIX}/products?${params}`);

    return {
      data: (body.items ?? []).map(toProduct),
      meta: { page: body.page, limit: body.pageSize, total: body.totalCount },
    };
  },

  /**
   * Obtiene el detalle de un producto por su id (FE-US-13).
   *
   * @param {string} productId Identificador numérico del producto (ej. "3").
   * @returns {Promise<Object>} Producto completo adaptado a la UI.
   * @throws {Error} `HTTP 404` cuando el producto no existe.
   * @throws {Error} `HTTP <status>` para otros fallos del backend.
   */
  async getById(productId) {
    const body = await http.get(`${API_PREFIX}/products/${encodeURIComponent(productId)}`);
    return toProductDetail(body);
  },

    /**
   * Categorías con productos para un texto de búsqueda (o todas si no hay texto).
   * Se vuelve a pedir cada vez que cambia la búsqueda, así el filtro nunca queda estático.
   *
   * @param {{q?: string}} [options] Texto de búsqueda actual.
   * @returns {Promise<{value: string, label: string, count: number}[]>}
   * @throws {Error} `HTTP <status>` cuando el backend responde con error.
   */
  async listCategories({ q = '' } = {}) {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    const suffix = params.size ? `?${params}` : '';

    const body = await http.get(`${API_PREFIX}/products/categories${suffix}`);

    return (Array.isArray(body) ? body : []).map((item) => ({
      value: String(item.categoryId),
      label: item.name,
      count: item.productCount,
    }));
  },
};