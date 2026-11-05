import { Observable } from '../core/observable.js';
import {
  SELLER_PRODUCT_STATUS,
  sellerProductsModel,
} from '../models/seller-products-model.js';
import { formatPrice } from '../utils/format-price.js';

export const SELLER_PRODUCTS_STATUS = Object.freeze({
  LOADING: 'loading',
  READY: 'ready',
  EMPTY: 'empty',
  ERROR: 'error',
});

const STATUS_PRESENTATION = Object.freeze({
  [SELLER_PRODUCT_STATUS.DRAFT]: { label: 'Draft', tone: 'neutral' },
  [SELLER_PRODUCT_STATUS.PUBLISHED]: { label: 'Published', tone: 'success' },
  [SELLER_PRODUCT_STATUS.ARCHIVED]: { label: 'Archived', tone: 'neutral' },
  [SELLER_PRODUCT_STATUS.WITHDRAW]: { label: 'Withdrawn', tone: 'warning' },
});

function buildSummary(products) {
  const count = (status) => products.filter((product) => product.status === status).length;
  return [
    {
      status: SELLER_PRODUCT_STATUS.DRAFT,
      label: 'Draft',
      count: count(SELLER_PRODUCT_STATUS.DRAFT),
      tone: 'neutral',
    },
    {
      status: SELLER_PRODUCT_STATUS.PUBLISHED,
      label: 'Published',
      count: count(SELLER_PRODUCT_STATUS.PUBLISHED),
      tone: 'success',
    },
    {
      status: SELLER_PRODUCT_STATUS.ARCHIVED,
      label: 'Archived',
      count: count(SELLER_PRODUCT_STATUS.ARCHIVED),
      tone: 'neutral',
    },
    {
      status: SELLER_PRODUCT_STATUS.WITHDRAW,
      label: 'Withdrawn',
      count: count(SELLER_PRODUCT_STATUS.WITHDRAW),
      tone: 'warning',
    },
  ];
}

function buildFilters(summary, total, selectedStatus) {
  return [
    { value: 'all', label: 'All', count: total },
    ...summary.map((item) => ({
      value: item.status,
      label: item.label,
      count: item.count,
    })),
  ].map((filter) => ({ ...filter, selected: filter.value === selectedStatus }));
}

function toViewProduct(product) {
  const status = STATUS_PRESENTATION[product.status] ?? {
    label: product.status,
    tone: 'neutral',
  };

  return {
    ...product,
    categoryLabel: Array.isArray(product.category)
      ? product.category.join(', ')
      : product.category,
    statusLabel: status.label,
    statusTone: status.tone,
    formattedPrice: Number.isFinite(product.price) ? formatPrice(product.price) : 'Not set',
    stockLabel: Number.isInteger(product.stock) ? `${product.stock} units` : 'Not set',
    formattedDate: new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/La_Paz',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(product.updatedAt)),
    editHref: `/seller/products/${encodeURIComponent(product.id)}/edit`,
  };
}

function createState(products, { selectedStatus = 'all', ...extra } = {}) {
  const summary = buildSummary(products);
  const normalizedStatus = selectedStatus === 'all'
    || Object.values(SELLER_PRODUCT_STATUS).includes(selectedStatus)
    ? selectedStatus
    : 'all';
  const visibleProducts = normalizedStatus === 'all'
    ? products
    : products.filter((product) => product.status === normalizedStatus);
  return {
    status: products.length ? SELLER_PRODUCTS_STATUS.READY : SELLER_PRODUCTS_STATUS.EMPTY,
    products: products.map(toViewProduct),
    visibleProducts: visibleProducts.map(toViewProduct),
    total: products.length,
    visibleTotal: visibleProducts.length,
    summary,
    filters: buildFilters(summary, products.length, normalizedStatus),
    selectedStatus: normalizedStatus,
    hasWithdrawnProducts: summary.some(
      (item) => item.status === SELLER_PRODUCT_STATUS.WITHDRAW && item.count > 0,
    ),
    pendingDelete: null,
    isDeleting: false,
    error: null,
    ...extra,
  };
}

/**
 * Estado y acciones de la pantalla de productos del vendedor (FE-US-24).
 * No toca el DOM: la View solamente refleja este estado y envía comandos.
 */
export function createSellerProductsVm({ model = sellerProductsModel } = {}) {
  let loadedProducts = [];
  const state = new Observable({
    status: SELLER_PRODUCTS_STATUS.LOADING,
    products: [],
    visibleProducts: [],
    total: 0,
    visibleTotal: 0,
    summary: buildSummary([]),
    filters: buildFilters(buildSummary([]), 0, 'all'),
    selectedStatus: 'all',
    hasWithdrawnProducts: false,
    pendingDelete: null,
    isDeleting: false,
    error: null,
  });

  async function load() {
    state.set({ ...state.value, status: SELLER_PRODUCTS_STATUS.LOADING, error: null });
    try {
      const products = await model.list();
      loadedProducts = Array.isArray(products) ? products : [];
      state.set(createState(loadedProducts, { selectedStatus: state.value.selectedStatus }));
    } catch (error) {
      state.set({
        ...state.value,
        status: SELLER_PRODUCTS_STATUS.ERROR,
        products: [],
        error: error?.message || 'Products could not be loaded.',
      });
    }
  }

  function requestDelete(productId) {
    const product = state.value.products.find((item) => item.id === String(productId));
    if (!product) return;
    state.set({ ...state.value, pendingDelete: product, error: null });
  }

  function cancelDelete() {
    if (state.value.isDeleting) return;
    state.set({ ...state.value, pendingDelete: null });
  }

  function setStatusFilter(status) {
    state.set(createState(loadedProducts, { selectedStatus: String(status) }));
  }

  async function confirmDelete() {
    const product = state.value.pendingDelete;
    if (!product || state.value.isDeleting) return;
    state.set({ ...state.value, isDeleting: true, error: null });
    try {
      const removed = await model.remove(product.id);
      if (!removed) throw new Error('The product no longer exists.');
      loadedProducts = await model.list();
      state.set(createState(loadedProducts, { selectedStatus: state.value.selectedStatus }));
    } catch (error) {
      state.set({
        ...state.value,
        isDeleting: false,
        error: error?.message || 'The product could not be deleted.',
      });
    }
  }

  return {
    state,
    load,
    retry: load,
    setStatusFilter,
    requestDelete,
    cancelDelete,
    confirmDelete,
  };
}
