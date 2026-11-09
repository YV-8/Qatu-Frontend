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

// Mock temporal. Cuando exista el endpoint, solamente este Model deberá cambiar.
let mockProducts = [
  {
    id: 'PRD-1048',
    name: 'Amanecer woven bag',
    category: 'Textiles',
    price: 185,
    stock: 8,
    status: SELLER_PRODUCT_STATUS.PUBLISHED,
    description: 'Handwoven by Bolivian artisans, with reinforced handles and an inner lining.',
    updatedAt: '2026-10-28T14:30:00-04:00',
    photo: productPhoto('#ead9bd', '#a96559', 'Amanecer woven bag'),
  },
  {
    id: 'PRD-1039',
    name: 'Kantu ceramic mug',
    category: 'Ceramics',
    price: 72,
    stock: 14,
    status: SELLER_PRODUCT_STATUS.PUBLISHED,
    updatedAt: '2026-10-24T09:10:00-04:00',
    photo: productPhoto('#dce8dc', '#3f7654', 'Kantu ceramic mug'),
  },
  {
    id: 'PRD-1027',
    name: 'Andean table runner',
    category: 'Home Decor',
    price: 135,
    stock: 0,
    status: SELLER_PRODUCT_STATUS.WITHDRAW,
    updatedAt: '2026-10-18T16:45:00-04:00',
    photo: productPhoto('#f1dfd8', '#b74432', 'Andean table runner'),
  },
  {
    id: 'PRD-1012',
    name: 'Puka handmade notebook',
    category: 'Stationery',
    price: 48,
    stock: 3,
    status: SELLER_PRODUCT_STATUS.ARCHIVED,
    updatedAt: '2026-09-30T11:20:00-04:00',
    photo: productPhoto('#d9e6e9', '#367d91', 'Puka handmade notebook'),
  },
  {
    id: 'PRD-1005',
    name: 'Inti silver earrings',
    category: 'Jewelry',
    price: 210,
    stock: 5,
    status: SELLER_PRODUCT_STATUS.PUBLISHED,
    updatedAt: '2026-09-22T08:15:00-04:00',
    photo: productPhoto('#eee1c8', '#d9a52e', 'Aretes de plata Inti'),
  },
];

mockProducts = mockProducts.map((product) => ({
  ...product,
  images: [product.photo],
}));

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

const IMAGE_CACHE_STORAGE_KEY = 'qatu_seller_uploaded_images';
const localImageCache = new Map();

try {
  const rawCache = sessionStorage.getItem(IMAGE_CACHE_STORAGE_KEY);
  if (rawCache) {
    Object.entries(JSON.parse(rawCache)).forEach(([key, val]) => {
      if (typeof val === 'string') localImageCache.set(key, val);
    });
  }
} catch {
  // Ignorar errores de sessionStorage
}

function saveImageToLocalCache(placeholderUrl, dataUrl) {
  localImageCache.set(placeholderUrl, dataUrl);
  try {
    sessionStorage.setItem(
      IMAGE_CACHE_STORAGE_KEY,
      JSON.stringify(Object.fromEntries(localImageCache)),
    );
  } catch {
    // Si excede la cuota de sessionStorage, se mantiene en memoria durante la sesión
  }
}

function resolveImageUrl(url) {
  const value = String(url ?? '').trim();
  if (!value) return '';
  return localImageCache.get(value) ?? value;
}

function toApiImageUrl(url, index) {
  const value = String(url ?? '').trim();
  if (!value) return '';
  if (value.length <= 2048) return value;
  for (const [cachedPlaceholder, cachedDataUrl] of localImageCache.entries()) {
    if (cachedDataUrl === value) return cachedPlaceholder;
  }
  const placeholder = `https://picsum.photos/seed/qatu-${Date.now()}-${index + 1}/640/420`;
  saveImageToLocalCache(placeholder, value);
  return placeholder;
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

  /** @returns {Promise<Object[]>} Productos del vendedor, sin filtrar por estado. */
  async list() {
    try {
      let data = await http.get('/seller/products', {
        params: {
          '$select': 'ProductId,Name,Price,StockQuantity,Status,MainImageUrl,Categories,CreatedAt,UpdatedAt',
          '$count': true,
        },
      });
      const items = [];
      let hasProductList = false;

      while (data) {
        const pageItems = Array.isArray(data)
          ? data
          : (Array.isArray(data?.items)
            ? data.items
            : (Array.isArray(data?.value) ? data.value : null));
        if (!pageItems) break;

        hasProductList = true;
        items.push(...pageItems);
        const nextLink = Array.isArray(data) ? null : data['@odata.nextLink'] ?? data.nextLink;
        if (!nextLink) break;
        data = await http.get(nextLink);
      }

      if (hasProductList) {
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
      }
    } catch {
      // Fallback a mockProducts si GET /seller/products aún no está activo
    }
    return mockProducts.map(cloneProduct);
  },

  /** Obtiene el detalle editable de un producto del vendedor. */
  async getById(productId) {
    const targetId = String(productId);
    const localMatch = mockProducts.find((item) => item.id === targetId);

    try {
      await this.listCategories();
      const sellerItems = await this.list();
      const sellerItem = sellerItems.find((item) => item.id === targetId);

      if (sellerItem) {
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

        const images = localMatch?.images?.length
          ? localMatch.images
          : (detailImages.length ? detailImages : sellerItem.images);
        const category = detailCategories.length ? detailCategories : sellerItem.category;

        return cloneProduct({
          ...sellerItem,
          description:
            detail?.description
            ?? detail?.Description
            ?? localMatch?.description
            ?? sellerItem.description
            ?? '',
          category,
          images,
          photo: images[0] ?? sellerItem.photo,
          updatedAt: detail?.updatedAt ?? detail?.UpdatedAt ?? sellerItem.updatedAt,
        });
      }
    } catch {
      // Fallback a mock local
    }

    return localMatch ? cloneProduct(localMatch) : null;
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
        url: toApiImageUrl(url, index),
        displayOrder: index + 1,
      })),
    };

    const response = await http.post('/seller/products', payload);
    const productId =
      response?.productId
      ?? response?.ProductId
      ?? response?.id
      ?? response?.Id
      ?? (1050 + mockProducts.length);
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
    mockProducts = [created, ...mockProducts];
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
        url: toApiImageUrl(url, index),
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

    const index = mockProducts.findIndex((item) => item.id === targetId);
    if (index >= 0) mockProducts[index] = updated;
    else mockProducts = [updated, ...mockProducts];

    return cloneProduct(updated);
  },

  /**
   * Elimina un producto del mock local.
   * @param {string} productId Identificador del producto.
   * @returns {Promise<boolean>} `true` cuando el producto existía.
   */
  async remove(productId) {
    const previousLength = mockProducts.length;
    mockProducts = mockProducts.filter((product) => product.id !== String(productId));
    return mockProducts.length < previousLength;
  },
};
