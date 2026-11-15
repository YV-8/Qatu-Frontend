import { http } from '../core/http-client.js';

/**
 * Estados que puede tener un producto administrado por el vendedor.
 * Se mantienen en el Model porque forman parte del dominio, no de la interfaz.
 */
export const SELLER_PRODUCT_STATUS = Object.freeze({
  DRAFT: 'draft',
  PUBLISHED: 'published',
  ARCHIVED: 'archived',
  WITHDRAW: 'withdraw',
});

const DEFAULT_CATEGORY_MAP = Object.freeze({
  Textiles: 1,
  Ceramics: 2,
  'Home Decor': 3,
  Stationery: 4,
  Jewelry: 5,
});

let categoryNameToId = { ...DEFAULT_CATEGORY_MAP };

// Imagen de respaldo cuando un producto del vendedor no tiene foto cargada
const productPhoto = (background, accent, label) =>
  `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420" role="img" aria-label="${label}">
      <rect width="640" height="420" fill="${background}"/>
      <circle cx="510" cy="80" r="125" fill="${accent}" opacity=".24"/>
      <path d="M90 330c80-160 150-160 230 0s150 160 230 0" fill="none" stroke="${accent}" stroke-width="38" opacity=".55"/>
      <rect x="205" y="92" width="230" height="238" rx="32" fill="${accent}" opacity=".88"/>
      <path d="M255 118c0-66 130-66 130 0" fill="none" stroke="#fff" stroke-width="18" opacity=".72"/>
    </svg>
  `)}`;

const cloneProduct = (product) => ({
  ...product,
  images: [...(product.images ?? [])],
  category: Array.isArray(product.category) ? [...product.category] : product.category,
});

function toCategoryIds(categories = []) {
  const list = Array.isArray(categories) ? categories : [categories].filter(Boolean);
  return list
    .map((item) => {
      if (typeof item === 'number' && Number.isInteger(item)) return item;
      const numeric = Number(item);
      if (Number.isInteger(numeric) && numeric > 0) return numeric;
      return categoryNameToId[String(item)] ?? null;
    })
    .filter((id) => Number.isInteger(id) && id > 0);
}

function normalizeBackendStatus(status) {
  const raw = String(status ?? '').toLowerCase();
  if (raw === 'withdrawn' || raw === 'withdraw') return SELLER_PRODUCT_STATUS.WITHDRAW;
  if (raw === 'published') return SELLER_PRODUCT_STATUS.PUBLISHED;
  if (raw === 'archived') return SELLER_PRODUCT_STATUS.ARCHIVED;
  return SELLER_PRODUCT_STATUS.DRAFT;
}

function toBackendStatus(status) {
  const raw = String(status ?? '').toLowerCase();
  if (raw === SELLER_PRODUCT_STATUS.WITHDRAW || raw === 'withdrawn') return 'withdrawn';
  if (raw === SELLER_PRODUCT_STATUS.PUBLISHED) return 'published';
  if (raw === SELLER_PRODUCT_STATUS.ARCHIVED) return 'archived';
  return 'draft';
}

function extractStatusFromMessage(message, fallbackStatus) {
  const match = String(message ?? '').match(/Status:\s*(\w+)/i);
  return match ? normalizeBackendStatus(match[1]) : normalizeBackendStatus(fallbackStatus);
}

function resolveImageUrl(url) {
  return String(url ?? '').trim();
}

function toApiImageUrl(url) {
  const value = String(url ?? '').trim();
  if (!value) return '';
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return parsed.href;
  } catch {
    // The error below explains the expected contract to the ViewModel.
  }
  throw new Error('Product images must be uploaded before sending them to the backend.');
}

export const sellerProductsModel = {
  /**
   * Obtiene las categorías disponibles desde el backend (GET /api/v1/categories)
   * y actualiza el mapa interno nombre -> categoryId.
   */
  async listCategories() {
    try {
      const data = await http.get('/categories');
      const items = Array.isArray(data)
        ? data
        : (Array.isArray(data?.value)
          ? data.value
          : (Array.isArray(data?.items) ? data.items : null));
      if (items && items.length > 0) {
        const nextMap = {};
        const names = [];
        items.forEach((item) => {
          const id = Number(item.categoryId ?? item.CategoryId ?? item.id ?? item.Id);
          const name = String(item.name ?? item.Name ?? '').trim();
          if (name && Number.isInteger(id) && id > 0) {
            nextMap[name] = id;
            names.push(name);
          }
        });
        if (names.length > 0) {
          categoryNameToId = nextMap;
          return names;
        }
      }
    } catch {
      // Si el endpoint de categorías aún no está disponible, se mantiene el mapa por defecto
    }
    return Object.keys(categoryNameToId);
  },

  /** @returns {Promise<Object[]>} Productos del vendedor autenticado, sin filtrar por estado. */
  async list() {
    let data;
    try {
      data = await http.get('/seller/products', {
        params: {
          '$select': 'ProductId,Name,Price,StockQuantity,Status,MainImageUrl,Categories,CreatedAt,UpdatedAt',
          '$count': true,
        },
      });
    } catch (error) {
      // Si el usuario tiene rol Seller sin workspace aprobado aún (403) o 404, mostramos estado vacío
      if (error?.status === 403 || error?.status === 404) {
        return [];
      }
      throw error;
    }
    const items = [];

    while (data) {
      const pageItems = Array.isArray(data)
        ? data
        : (Array.isArray(data?.items)
          ? data.items
          : (Array.isArray(data?.value) ? data.value : null));
      if (!pageItems) break;

      items.push(...pageItems);
      const nextLink = Array.isArray(data) ? null : data['@odata.nextLink'] ?? data.nextLink;
      if (!nextLink) break;
      data = await http.get(nextLink);
    }

    return items.map((item) => {
      const name = item.name ?? item.Name ?? 'Untitled product';
      const rawImages = item.images ?? item.Images;
      const mainImageUrl = item.mainImageUrl ?? item.MainImageUrl;
      const images = (Array.isArray(rawImages)
        ? rawImages.map((img) => (typeof img === 'string' ? img : (img?.url ?? img?.Url))).filter(Boolean)
        : [mainImageUrl].filter(Boolean)
      ).map(resolveImageUrl);
      const rawCategories = item.categories ?? item.Categories;
      const rawTags = item.tags ?? item.Tags;
      const categories = Array.isArray(rawCategories)
        ? rawCategories
          .map((cat) => {
            if (typeof cat === 'string') return cat;
            const catName = String(cat?.name ?? cat?.Name ?? '').trim();
            const catId = Number(cat?.categoryId ?? cat?.CategoryId ?? cat?.id ?? cat?.Id);
            if (catName && Number.isInteger(catId) && catId > 0) {
              categoryNameToId[catName] = catId;
            }
            return catName;
          })
          .filter(Boolean)
        : (Array.isArray(rawTags)
          ? rawTags.map((tag) => tag?.name ?? tag?.Name).filter(Boolean)
          : []);
      const photo = images[0] ?? productPhoto('#ead9bd', '#a96559', name);
      return {
        id: String(item.productId ?? item.ProductId ?? item.id ?? item.Id),
        name,
        description: item.description ?? item.Description ?? '',
        category: categories,
        price: item.price ?? item.Price ?? null,
        stock: item.stockQuantity ?? item.StockQuantity ?? item.stock ?? item.Stock ?? null,
        status: normalizeBackendStatus(item.status ?? item.Status),
        images: images.length ? images : [photo],
        photo,
        updatedAt:
          item.updatedAt
          ?? item.UpdatedAt
          ?? item.createdAt
          ?? item.CreatedAt
          ?? new Date().toISOString(),
      };
    });
  },

  /** Obtiene el detalle editable de un producto del vendedor. */
  async getById(productId) {
    const targetId = String(productId);
    await this.listCategories();
    const sellerItems = await this.list();
    const sellerItem = sellerItems.find((item) => item.id === targetId);
    if (!sellerItem) return null;

    let detail = null;
    try {
      detail = await http.get(`/products/${encodeURIComponent(targetId)}`);
    } catch {
      // GET /products/:id solo devuelve productos publicados; ignorar si es draft/withdrawn
    }

    const rawDetailImages = detail?.images ?? detail?.Images;
    const detailImages = Array.isArray(rawDetailImages)
      ? [...rawDetailImages]
        .sort((a, b) => (a?.displayOrder ?? a?.DisplayOrder ?? 0) - (b?.displayOrder ?? b?.DisplayOrder ?? 0))
        .map((img) => resolveImageUrl(typeof img === 'string' ? img : (img?.url ?? img?.Url)))
        .filter(Boolean)
      : [];
    const rawDetailCategories = detail?.categories ?? detail?.Categories;
    const detailCategories = Array.isArray(rawDetailCategories)
      ? rawDetailCategories
        .map((cat) => (typeof cat === 'string' ? cat : (cat?.name ?? cat?.Name)))
        .filter(Boolean)
      : [];

    const images = detailImages.length ? detailImages : sellerItem.images;
    const category = detailCategories.length ? detailCategories : sellerItem.category;

    return cloneProduct({
      ...sellerItem,
      description:
        detail?.description
        ?? detail?.Description
        ?? sellerItem.description
        ?? '',
      category,
      images,
      photo: images[0] ?? sellerItem.photo,
      updatedAt: detail?.updatedAt ?? detail?.UpdatedAt ?? sellerItem.updatedAt,
    });
  },

  /**
   * Publica o guarda un nuevo producto del vendedor enviándolo al backend:
   * POST /api/v1/seller/products
   */
  async create(changes) {
    const images = Array.isArray(changes.images)
      ? changes.images.filter(Boolean).map(String)
      : [];
    const categoryNames = Array.isArray(changes.category)
      ? [...changes.category]
      : [changes.category].filter(Boolean);

    const payload = {
      name: changes.name?.trim() || null,
      description: changes.description?.trim() || null,
      price: changes.price ?? null,
      stockQuantity: changes.stock ?? null,
      categoryIds: toCategoryIds(categoryNames),
      images: images.map((url, index) => ({
        url: toApiImageUrl(url),
        displayOrder: index + 1,
      })),
    };

    const response = await http.post('/seller/products', payload);
    const productId =
      response?.productId
      ?? response?.ProductId
      ?? response?.id
      ?? response?.Id;
    if (productId == null) {
      throw new Error('The API did not return the created product identifier.');
    }
    let finalStatus = normalizeBackendStatus(
      response?.status ?? response?.Status ?? changes.status,
    );

    if (changes.status === SELLER_PRODUCT_STATUS.WITHDRAW && finalStatus !== SELLER_PRODUCT_STATUS.WITHDRAW) {
      await http.patch(`/seller/products/${encodeURIComponent(productId)}/status`, {
        status: 'withdrawn',
      });
      finalStatus = SELLER_PRODUCT_STATUS.WITHDRAW;
    }

    const name = payload.name || 'Untitled product';
    const created = {
      id: String(productId),
      name,
      description: payload.description,
      category: categoryNames,
      price: changes.price ?? null,
      stock: changes.stock ?? null,
      status: finalStatus,
      images,
      photo: images[0] ?? productPhoto('#ead9bd', '#a96559', name),
      updatedAt: new Date().toISOString(),
      missingFields: response?.missingFields ?? response?.MissingFields ?? [],
    };
    if (typeof window !== 'undefined') {
      window.dispatchEvent?.(new CustomEvent('seller:products-changed'));
    }
    return cloneProduct(created);
  },

  /**
   * Guarda todos los campos editables del producto en el backend:
   * PUT /api/v1/seller/products/:id + PATCH /api/v1/seller/products/:id/status cuando cambia el estado.
   */
  async update(productId, changes) {
    const targetId = String(productId);
    const images = Array.isArray(changes.images)
      ? changes.images.filter(Boolean).map(String)
      : [];
    const categoryNames = Array.isArray(changes.category)
      ? [...changes.category]
      : [changes.category].filter(Boolean);

    const payload = {
      name: changes.name?.trim() || null,
      description: changes.description?.trim() || null,
      price: changes.price ?? null,
      stockQuantity: changes.stock ?? null,
      categoryIds: toCategoryIds(categoryNames),
      images: images.map((url, index) => ({
        url: toApiImageUrl(url),
        displayOrder: index + 1,
      })),
    };

    const updateResponse = await http.put(
      `/seller/products/${encodeURIComponent(targetId)}`,
      payload,
    );

    const desiredStatus = normalizeBackendStatus(changes.status);
    let finalStatus = extractStatusFromMessage(
      updateResponse?.message ?? updateResponse?.Message,
      desiredStatus,
    );

    if (desiredStatus !== SELLER_PRODUCT_STATUS.DRAFT && finalStatus !== desiredStatus) {
      const statusResponse = await http.patch(
        `/seller/products/${encodeURIComponent(targetId)}/status`,
        { status: toBackendStatus(desiredStatus) },
      );
      finalStatus = normalizeBackendStatus(
        statusResponse?.newStatus
          ?? statusResponse?.NewStatus
          ?? statusResponse?.status
          ?? statusResponse?.Status
          ?? desiredStatus,
      );
    }

    const name = payload.name || 'Untitled product';
    const updated = {
      id: targetId,
      name,
      description: payload.description ?? '',
      category: categoryNames,
      price: changes.price ?? null,
      stock: changes.stock ?? null,
      status: finalStatus,
      images,
      photo: images[0] ?? productPhoto('#ead9bd', '#a96559', name),
      updatedAt:
        updateResponse?.updatedAt
        ?? updateResponse?.UpdatedAt
        ?? new Date().toISOString(),
    };

    if (typeof window !== 'undefined') {
      window.dispatchEvent?.(new CustomEvent('seller:products-changed'));
    }
    return cloneProduct(updated);
  },

  /**
   * El backend no expone endpoint DELETE para productos de vendedor.
   * @param {string} _productId Identificador del producto.
   */
  async remove(_productId) {
    throw new Error('Deleting products is not supported by the API.');
  },
};
