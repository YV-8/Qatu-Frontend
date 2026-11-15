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
  const categories = list.map((item) => ({
    id: String(item.categoryId ?? item.CategoryId),
    name: item.name ?? item.Name,
  }));
  if (categories.length === 0) return null;
  return categories.length === 1 ? categories[0] : categories;
}

/**
 * Convierte un ítem del listado del backend al producto que usa la UI.
 * Backend: { productId, name, description, price, stockQuantity,
 *            mainImageUrl, tags[{categoryId, name}], averageRating, ratingCount }
 */
function toProduct(item) {
  const tags = item.tags ?? item.Tags ?? [];
  return {
    id: String(item.productId ?? item.ProductId),
    name: item.name ?? item.Name,
    description: item.description ?? item.Description,
    price: item.price ?? item.Price,
    stock: item.stockQuantity ?? item.StockQuantity,
    photo: item.mainImageUrl ?? item.MainImageUrl ?? FALLBACK_PHOTO,
    categoryId: tags[0] ? String(tags[0].categoryId ?? tags[0].CategoryId) : null,
    category: toCategories(tags),
    rating: item.averageRating ?? item.AverageRating,
    ratingCount: item.ratingCount ?? item.RatingCount,
  };
}

/**
 * Convierte el detalle del backend (ProductDetailsDto) al producto de la UI.
 * Supuesto a verificar en la pantalla de detalle: `seller` como { id, name }.
 */
function toProductDetail(item) {
  const rawImages = item.images ?? item.Images ?? [];
  const images = rawImages
    .map((image) => (typeof image === 'string' ? image : (image?.url ?? image?.Url)))
    .filter(Boolean);
  const categories = item.categories ?? item.Categories ?? [];
  const seller = item.seller ?? item.Seller;
  return {
    id: String(item.productId ?? item.ProductId),
    name: item.name ?? item.Name,
    description: item.description ?? item.Description,
    price: item.price ?? item.Price,
    stock: item.stockQuantity ?? item.StockQuantity,
    photo: images[0] ?? FALLBACK_PHOTO,
    images: images.length ? images : [FALLBACK_PHOTO],
    categoryId: categories[0] ? String(categories[0].categoryId ?? categories[0].CategoryId) : null,
    category: toCategories(categories),
    seller: seller
      ? {
          id: seller.sellerId ?? seller.SellerId,
          name: seller.displayName ?? seller.DisplayName,
        }
      : null,
    rating: item.averageRating ?? item.AverageRating,
    ratingCount: item.ratingCount ?? item.RatingCount,
    additionalInfo: item.additionalInfo ?? item.AdditionalInfo ?? {},
  };
}

function escapeODataString(value) {
  return String(value ?? '').replace(/'/g, "''");
}

function toODataOrderBy(sort) {
  switch (sort) {
    case 'price_asc':
      return 'Price asc,ProductId asc';
    case 'price_desc':
      return 'Price desc,ProductId desc';
    case 'rating':
    case 'rating_desc':
      return 'AverageRating desc,ProductId desc';
    case 'name_asc':
      return 'Name asc,ProductId asc';
    case 'newest':
    default:
      return 'ProductId desc';
  }
}

function toODataFilter({
  category = '',
  q = '',
  minPrice = '',
  maxPrice = '',
} = {}) {
  const clauses = [];
  const trimmedQuery = String(q ?? '').trim();
  if (trimmedQuery) {
    const escaped = escapeODataString(trimmedQuery.toLowerCase());
    clauses.push(
      `(contains(tolower(Name),'${escaped}') or contains(tolower(Description),'${escaped}'))`,
    );
  }
  const trimmedCategory = String(category ?? '').trim();
  if (trimmedCategory) {
    const numericCategory = Number(trimmedCategory);
    if (Number.isInteger(numericCategory) && numericCategory > 0) {
      clauses.push(`Tags/any(t: t/CategoryId eq ${numericCategory})`);
    } else {
      clauses.push(`Tags/any(t: t/Name eq '${escapeODataString(trimmedCategory)}')`);
    }
  }
  if (minPrice !== '' && minPrice != null && Number.isFinite(Number(minPrice))) {
    clauses.push(`Price ge ${Number(minPrice)}`);
  }
  if (maxPrice !== '' && maxPrice != null && Number.isFinite(Number(maxPrice))) {
    clauses.push(`Price le ${Number(maxPrice)}`);
  }
  return clauses.join(' and ');
}

/**
 * Servicio de productos: capa de datos del catálogo.
 *
 * Concentra el contrato del backend (GET /api/v1/Products con OData) para que si la API
 * cambia, el cambio ocurra en un solo archivo. Devuelve la estructura
 * paginada que usa la UI: { data: Product[], meta: { page, limit, total } }.
 */
export const productsService = {
  /**
   * Lista productos paginados del catálogo general usando OData.
   */
  async list({
    category = '',
    q = '',
    page = 1,
    limit = 12,
    sort = '',
    minPrice = '',
    maxPrice = '',
  } = {}) {
    const params = new URLSearchParams();
    params.set('$select', 'ProductId,Name,Description,Price,StockQuantity,MainImageUrl,Tags,AverageRating,RatingCount');
    params.set('$orderby', toODataOrderBy(sort));
    params.set('$top', String(limit));
    params.set('$skip', String((page - 1) * limit));
    params.set('$count', 'true');

    const filter = toODataFilter({ category, q, minPrice, maxPrice });
    if (filter) params.set('$filter', filter);

    const body = await http.get(`${API_PREFIX}/Products?${params}`);
    const items = Array.isArray(body)
      ? body
      : (Array.isArray(body?.value)
        ? body.value
        : (Array.isArray(body?.items) ? body.items : []));
    const total = body?.['@odata.count'] ?? body?.totalCount ?? items.length;

    return {
      data: items.map(toProduct),
      meta: { page, limit, total: Number(total) || 0 },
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
   * Categorías disponibles en el catálogo (GET /api/v1/categories).
   */
  async listCategories({ q = '' } = {}) {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    const suffix = params.size ? `?${params}` : '';

    const body = await http
      .get(`${API_PREFIX}/categories`)
      .catch(() => http.get(`${API_PREFIX}/products/categories${suffix}`));
    const items = Array.isArray(body)
      ? body
      : (Array.isArray(body?.value) ? body.value : []);

    return items.map((item) => ({
      value: String(item.categoryId ?? item.CategoryId),
      label: item.name ?? item.Name,
      count: item.productCount ?? item.ProductCount,
    }));
  },
};