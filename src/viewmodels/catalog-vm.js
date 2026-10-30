import { Observable } from '../core/observable.js';
import { productModel } from '../models/product-model.js';
import { CATALOG_SORT_OPTIONS, SORT_OPTIONS } from '../models/product-sort-options.js';
import { validateSearch, isSearchRejected } from '../utils/search-query.js';

/**
 * Estados posibles del catálogo (AC: loading, error y empty).
 */
export const CATALOG_STATUS = Object.freeze({
  LOADING: 'loading',
  READY: 'ready',
  EMPTY: 'empty',
  EMPTY_SEARCH: 'empty_search',
  ERROR: 'error',
});
const EMPTY_FILTERS = Object.freeze({
  q: '',
  category: '',
  author: '',
  minPrice: '',
  maxPrice: '',
});

function normalizePrice(value) {
  if (value === '' || value == null) return '';
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? String(number) : '';
}

/**
 * Crea el ViewModel del catálogo de productos (FE-US-12 y FE-US-15).
 *
 * @param {Object} [options] Opciones inyectables (para tests/demo).
 * @param {Function} [options.listProducts] Implementación de listado
 *   compatible con `productModel.list` (por defecto, el modelo de productos).
 * @param {Function} [options.listCategories] Fuente independiente de categorías.
 * @param {number} [options.limit] Tamaño de página por defecto.
 * @param {string} [options.sort] Orden inicial válido del catálogo.
 * @param {string} [options.q] Texto inicial obtenido de la URL (se valida: 2 a 100 caracteres).
 * @param {string} [options.category] Categoría inicial obtenida de la URL.
 * @param {string|number} [options.minPrice] Precio mínimo inicial.
 * @param {string|number} [options.maxPrice] Precio máximo inicial.
 * @param {string} [options.author] Autor inicial obtenido de la URL.
 * @returns {{state: Observable, load: Function, search: Function, setSearch: Function,
 *   setSort: Function, clearFilters: Function, goToPage: Function, retry: Function}}
 */
export function createCatalogVm({
  listProducts = productModel.list,
  listCategories = productModel.listCategories,
  limit = 12,
  sort = SORT_OPTIONS.NEWEST,
  q = '',
  category = '',
  minPrice = '',
  maxPrice = '',
  author = '',
} = {}) {
  const initialSort = CATALOG_SORT_OPTIONS.some((option) => option.value === sort)
    ? sort
    : SORT_OPTIONS.NEWEST;
  const normalizedMinPrice = normalizePrice(minPrice);
  const normalizedMaxPrice = normalizePrice(maxPrice);
  const hasInvalidRange = normalizedMinPrice !== '' && normalizedMaxPrice !== ''
    && Number(normalizedMinPrice) > Number(normalizedMaxPrice);

  // Un texto inicial inválido (p. ej. ?q=a escrito a mano en la URL) se descarta.
  const initialSearch = validateSearch(q);
  const startQuery = isSearchRejected(initialSearch) ? '' : initialSearch.query;

  const state = new Observable({
    status: CATALOG_STATUS.LOADING,
    products: [],
    meta: { page: 1, limit, total: 0, totalPages: 1 },
    filters: {
      ...EMPTY_FILTERS,
      q: startQuery,
      category: String(category ?? ''),
      minPrice: hasInvalidRange ? '' : normalizedMinPrice,
      maxPrice: hasInvalidRange ? '' : normalizedMaxPrice,
      author: String(author ?? ''),
    },
    sort: initialSort,
    options: { categories: [], authors: [] },
    error: null,
  });

  // Correlación de peticiones: evita que una respuesta vieja pise a la nueva.
  let latestRequest = 0;
  let categoryOptionsPromise;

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

  function hasActiveFilters(filters) {
    return Object.values(filters).some(Boolean);
  }

  function toOption(raw) {
    if (raw == null || raw === '') return null;

    if (typeof raw === 'object') {
      const label = raw.name ?? raw.label ?? raw.title ?? raw.id;
      const value = raw.value ?? raw.id ?? raw.slug ?? label;
      return label == null ? null : { value: String(value), label: String(label) };
    }

    return { value: String(raw), label: String(raw) };
  }

  function mergeOptions(current, products) {
    const categories = new Map(current.categories.map((option) => [option.value, option]));
    const authors = new Map(current.authors.map((option) => [option.value, option]));

    for (const product of products) {
      const productCategories = Array.isArray(product.category)
        ? product.category
        : [product.category];
      for (const rawCategory of productCategories) {
        const option = toOption(rawCategory);
        if (option) categories.set(option.value, option);
      }
      const authorOption = toOption(product.author ?? product.seller);
      if (authorOption) authors.set(authorOption.value, authorOption);
    }

    if (categories.size === current.categories.length && authors.size === current.authors.length) {
      return current;
    }

    const sorted = (map) => [...map.values()].sort((a, b) => a.label.localeCompare(b.label));
    return { categories: sorted(categories), authors: sorted(authors) };
  }

  function getCategoryOptions() {
    if (typeof listCategories !== 'function') return Promise.resolve([]);
    categoryOptionsPromise ??= Promise.resolve(listCategories())
      .then((categories) => (Array.isArray(categories) ? categories : []))
      .catch(() => []);
    return categoryOptionsPromise;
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
    const { q: query, category: categoryId, author: authorId, minPrice: min, maxPrice: max } =
      state.value.filters;
    const { sort: currentSort } = state.value;
    state.set({
      ...state.value,
      status: CATALOG_STATUS.LOADING,
      meta: { ...state.value.meta, page },
      error: null,
    });
    try {
      const [response, availableCategories] = await Promise.all([
        listProducts({
          page,
          limit,
          q: query,
          category: categoryId,
          minPrice: min,
          maxPrice: max,
          sort: currentSort,
        }),
        getCategoryOptions(),
      ]);
      if (requestId !== latestRequest) return; // respuesta obsoleta

      let products = Array.isArray(response?.data) ? response.data : [];

      // `q` y `category` YA los filtra el backend (búsqueda full-text sin acentos
      // y categoryId). No se vuelven a filtrar aquí: un filtro local por texto
      // descartaría resultados válidos (p. ej. "cafe" contra "Café").
      //
      // Lo siguiente todavía no existe en el backend, así que se aplica localmente.
      // OJO: solo afecta a la página cargada; los totales y la paginación no lo
      // reflejan hasta que el backend soporte autor y rango de precios.
      if (authorId) {
        products = products.filter((product) => {
          const option = toOption(product.author ?? product.seller);
          return option?.value === authorId;
        });
      }
      if (min !== '') {
        products = products.filter((product) => Number(product.price) >= Number(min));
      }
      if (max !== '') {
        products = products.filter((product) => Number(product.price) <= Number(max));
      }

      // AC: "sin resultados" de una búsqueda ≠ catálogo vacío.
      const emptyStatus = hasActiveFilters(state.value.filters)
        ? CATALOG_STATUS.EMPTY_SEARCH
        : CATALOG_STATUS.EMPTY;
      state.set({
        ...state.value,
        status: products.length ? CATALOG_STATUS.READY : emptyStatus,
        products,
        meta: normalizeMeta(response?.meta, page),
        options: mergeOptions({
          ...state.value.options,
          categories: availableCategories.length
            ? availableCategories.map(toOption).filter(Boolean)
            : state.value.options.categories,
        }, products),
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

  /**
   * Aplica un término de búsqueda y recarga desde la página 1 (FE-US-15).
   * - Texto inválido (muy corto o muy largo): se ignora, los resultados no cambian.
   * - Texto vacío: limpia la búsqueda y vuelve al catálogo.
   * - Mismo texto que el actual: no repite la petición.
   *
   * @param {string} query Texto a buscar (queda como filtro activo).
   * @returns {Promise<void>} Se resuelve cuando el estado quedó actualizado.
   */
  function search(query) {
    const result = validateSearch(query);
    if (isSearchRejected(result)) return Promise.resolve();
    if (result.query === state.value.filters.q) return Promise.resolve();

    state.set({
      ...state.value,
      status: CATALOG_STATUS.LOADING,
      filters: { ...state.value.filters, q: result.query },
      error: null,
    });
    return load(1);
  }

  function updateFilter(name, value) {
    state.set({
      ...state.value,
      status: CATALOG_STATUS.LOADING,
      filters: { ...state.value.filters, [name]: value },
      error: null,
    });
    return load(1);
  }

  function setPriceRange({ minPrice: nextMin = '', maxPrice: nextMax = '' } = {}) {
    const normalizedMin = normalizePrice(nextMin);
    const normalizedMax = normalizePrice(nextMax);
    const invalidRange = normalizedMin !== '' && normalizedMax !== ''
      && Number(normalizedMin) > Number(normalizedMax);
    state.set({
      ...state.value,
      status: CATALOG_STATUS.LOADING,
      filters: {
        ...state.value.filters,
        minPrice: invalidRange ? '' : normalizedMin,
        maxPrice: invalidRange ? '' : normalizedMax,
      },
      error: null,
    });
    return load(1);
  }

  return {
    state,
    load,
    search,
    setSearch: search,
    setCategory: (categoryId) => updateFilter('category', categoryId),
    setAuthor: (authorId) => updateFilter('author', authorId),
    setPriceRange,
    setSort: (nextSortValue) => {
      const nextSort = CATALOG_SORT_OPTIONS.some((option) => option.value === nextSortValue)
        ? nextSortValue
        : SORT_OPTIONS.NEWEST;

      state.set({
        ...state.value,
        status: CATALOG_STATUS.LOADING,
        sort: nextSort,
        error: null,
      });
      return load(1);
    },
    /**
     * Limpia todos los filtros activos y recarga el catálogo (AC:
     * botón "Limpiar filtros" del estado sin resultados).
     *
     * @returns {Promise<void>} Se resuelve cuando el estado quedó actualizado.
     */
    clearFilters: () => {
      state.set({
        ...state.value,
        status: CATALOG_STATUS.LOADING,
        filters: { ...EMPTY_FILTERS },
        sort: SORT_OPTIONS.NEWEST,
        error: null,
      });
      return load(1);
    },
    /**
     * Navega a una página del catálogo.
     * @param {number} page Página destino (base 1).
     * @returns {Promise<void>}
     */
    goToPage: (page) => {
      const nextPage = Number.isSafeInteger(Number(page)) && Number(page) > 0
        ? Number(page)
        : 1;
      return load(nextPage);
    },
    /**
     * Reintenta la carga de la página actual (botón "Reintentar").
     * @returns {Promise<void>}
     */
    retry: () => load(state.value.meta.page || 1),
  };
}