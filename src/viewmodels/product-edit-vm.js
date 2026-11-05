import { Observable } from '../core/observable.js';
import {
  SELLER_PRODUCT_STATUS,
  sellerProductsModel,
} from '../models/seller-products-model.js';

export const PRODUCT_EDIT_STATUS = Object.freeze({
  LOADING: 'loading',
  READY: 'ready',
  NOT_FOUND: 'not-found',
  SAVING: 'saving',
  SAVED: 'saved',
  ERROR: 'error',
});

export const PRODUCT_CATEGORIES = Object.freeze([
  'Textiles',
  'Ceramics',
  'Home Decor',
  'Stationery',
  'Jewelry',
]);

export const PRODUCT_STATUS_OPTIONS = Object.freeze([
  {
    value: SELLER_PRODUCT_STATUS.DRAFT,
    label: 'Draft — incomplete information',
    tone: 'warning',
    help: 'Incomplete draft, not visible to customers.',
  },
  {
    value: SELLER_PRODUCT_STATUS.PUBLISHED,
    label: 'Published — visible to customers',
    tone: 'success',
    help: 'This product is published and visible in the store.',
  },
  {
    value: SELLER_PRODUCT_STATUS.ARCHIVED,
    label: 'Archived — saved, not visible',
    tone: 'neutral',
    help: 'This product is archived and kept for reference.',
  },
  {
    value: SELLER_PRODUCT_STATUS.WITHDRAW,
    label: 'Withdrawn — removed from sale',
    tone: 'danger',
    help: 'This product has been withdrawn and is not available to customers.',
  },
]);

export const MAX_PRODUCT_IMAGES = 5;
export const MIN_PRODUCT_PRICE = 1;
export const MAX_PRODUCT_PRICE = 2000;
export const MIN_PRODUCT_STOCK = 1;

const ESSENTIAL_FIELDS = Object.freeze([
  { field: 'name', label: 'name' },
  { field: 'description', label: 'description' },
  { field: 'price', label: 'price' },
  { field: 'stock', label: 'stock' },
  { field: 'categories', label: 'category' },
  { field: 'images', label: 'image' },
]);

const emptyForm = () => ({
  name: '',
  description: '',
  price: '',
  stock: '',
  images: [],
  categories: [],
  status: SELLER_PRODUCT_STATUS.PUBLISHED,
});

function toForm(product) {
  return {
    name: product.name ?? '',
    description: product.description ?? '',
    price: String(product.price ?? ''),
    stock: String(product.stock ?? ''),
    images: [...(product.images?.length ? product.images : [product.photo].filter(Boolean))],
    categories: Array.isArray(product.category)
      ? [...product.category]
      : [product.category].filter(Boolean),
    status: product.status ?? SELLER_PRODUCT_STATUS.PUBLISHED,
  };
}

function validate(form) {
  const errors = {};
  if (form.name.trim() && form.name.trim().length < 3) {
    errors.name = 'The name must be at least 3 characters long.';
  }
  if (
    form.price !== ''
    && (!Number.isFinite(Number(form.price))
      || Number(form.price) < MIN_PRODUCT_PRICE
      || Number(form.price) > MAX_PRODUCT_PRICE)
  ) {
    errors.price = `Enter a price between USD ${MIN_PRODUCT_PRICE} and USD ${MAX_PRODUCT_PRICE}.`;
  }
  if (
    form.stock !== ''
    && (!Number.isInteger(Number(form.stock)) || Number(form.stock) < MIN_PRODUCT_STOCK)
  ) {
    errors.stock = `Enter a whole-number stock value of ${MIN_PRODUCT_STOCK} or more.`;
  }
  if (!Object.values(SELLER_PRODUCT_STATUS).includes(form.status)) {
    errors.status = 'Select a valid status.';
  }
  return errors;
}

function getMissingEssentialFields(form) {
  return ESSENTIAL_FIELDS.filter(({ field }) => {
    const value = form[field];
    if (Array.isArray(value)) return value.length === 0;
    return String(value ?? '').trim() === '';
  });
}

function normalizeProductName(value) {
  return String(value ?? '')
    .replace(/^\s+/, '')
    .replace(/\s{2,}/g, ' ');
}

function withDraftState(form) {
  const missing = getMissingEssentialFields(form);
  return {
    isDraft: missing.length > 0,
    missingEssentialFields: missing.map(({ field }) => field),
    missingEssentialLabels: missing.map(({ label }) => label),
  };
}

function formatUpdatedAt(value) {
  if (!value) return 'No updates recorded';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'No updates recorded';
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/La_Paz',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

function buildPayload(form, status = form.status) {
  return {
    name: form.name.trim(),
    description: form.description.trim(),
    price: form.price === '' ? null : Number(form.price),
    stock: form.stock === '' ? null : Number(form.stock),
    images: [...form.images],
    category: [...form.categories],
    status,
  };
}

export function createProductEditVm({ model = sellerProductsModel } = {}) {
  let original = emptyForm();
  let lastNonDraftStatus = SELLER_PRODUCT_STATUS.WITHDRAW;
  const initialDraftState = withDraftState(emptyForm());
  const state = new Observable({
    status: PRODUCT_EDIT_STATUS.LOADING,
    productId: null,
    form: emptyForm(),
    errors: {},
    confirmation: null,
    error: null,
    isDirty: false,
    categoryOptions: PRODUCT_CATEGORIES,
    statusOptions: PRODUCT_STATUS_OPTIONS,
    updatedAt: null,
    formattedUpdatedAt: 'No updates recorded',
    ...initialDraftState,
  });

  function set(next) {
    state.set({ ...state.value, ...next });
  }

  async function load(productId) {
    set({ status: PRODUCT_EDIT_STATUS.LOADING, productId: String(productId), error: null });
    try {
      const product = await model.getById(productId);
      if (!product) {
        set({ status: PRODUCT_EDIT_STATUS.NOT_FOUND });
        return;
      }
      original = toForm(product);
      const draftState = withDraftState(original);
      lastNonDraftStatus = original.status === SELLER_PRODUCT_STATUS.DRAFT
        ? SELLER_PRODUCT_STATUS.WITHDRAW
        : original.status;
      if (draftState.isDraft) original.status = SELLER_PRODUCT_STATUS.DRAFT;
      else if (original.status === SELLER_PRODUCT_STATUS.DRAFT) {
        original.status = lastNonDraftStatus;
      }
      set({
        status: PRODUCT_EDIT_STATUS.READY,
        form: { ...original, images: [...original.images] },
        errors: {},
        isDirty: false,
        updatedAt: product.updatedAt ?? null,
        formattedUpdatedAt: formatUpdatedAt(product.updatedAt),
        ...draftState,
      });
    } catch (error) {
      set({ status: PRODUCT_EDIT_STATUS.ERROR, error: error?.message || 'The product could not be loaded.' });
    }
  }

  function updateField(field, value) {
    if (!(field in state.value.form)) return;
    const normalizedValue = field === 'name' ? normalizeProductName(value) : value;
    let form = { ...state.value.form, [field]: normalizedValue };
    if (field === 'status' && normalizedValue !== SELLER_PRODUCT_STATUS.DRAFT) {
      lastNonDraftStatus = normalizedValue;
    }
    const draftState = withDraftState(form);
    form = {
      ...form,
      status: draftState.isDraft
        ? SELLER_PRODUCT_STATUS.DRAFT
        : (form.status === SELLER_PRODUCT_STATUS.DRAFT ? lastNonDraftStatus : form.status),
    };
    const errors = { ...state.value.errors };
    delete errors[field];
    set({
      form,
      errors,
      isDirty: JSON.stringify(form) !== JSON.stringify(original),
      error: null,
      ...draftState,
    });
  }

  function addImage(dataUrl) {
    return addImages([dataUrl]);
  }

  function addImages(dataUrls) {
    const candidates = dataUrls.filter(Boolean);
    const available = Math.max(0, MAX_PRODUCT_IMAGES - state.value.form.images.length);
    const accepted = candidates.slice(0, available);
    if (accepted.length) {
      updateField('images', [...state.value.form.images, ...accepted]);
    }
    return {
      added: accepted.length,
      rejected: candidates.length - accepted.length,
      total: state.value.form.images.length,
    };
  }

  function removeImage(index) {
    updateField('images', state.value.form.images.filter((_, itemIndex) => itemIndex !== index));
  }

  function moveImage(fromIndex, toIndex) {
    const images = [...state.value.form.images];
    if (
      fromIndex < 0 || fromIndex >= images.length
      || toIndex < 0 || toIndex >= images.length
      || fromIndex === toIndex
    ) return;
    const [image] = images.splice(fromIndex, 1);
    images.splice(toIndex, 0, image);
    updateField('images', images);
  }

  function setImageError(message) {
    const errors = { ...state.value.errors };
    if (message) errors.images = message;
    else delete errors.images;
    set({ errors });
  }

  function requestSave() {
    const errors = validate(state.value.form);
    if (Object.keys(errors).length) {
      set({ errors, error: 'Review the highlighted fields before saving.' });
      return false;
    }
    set({ confirmation: 'save', error: null });
    return true;
  }

  function requestCancel() {
    set({ confirmation: 'withdraw', error: null });
  }

  function closeConfirmation() {
    if (state.value.status === PRODUCT_EDIT_STATUS.SAVING) return;
    set({ confirmation: null });
  }

  async function persist(status) {
    set({ status: PRODUCT_EDIT_STATUS.SAVING, error: null });
    try {
      const draftState = withDraftState(state.value.form);
      const finalStatus = draftState.isDraft
        ? SELLER_PRODUCT_STATUS.DRAFT
        : (status === SELLER_PRODUCT_STATUS.DRAFT ? lastNonDraftStatus : status);
      const updated = await model.update(
        state.value.productId,
        buildPayload(state.value.form, finalStatus),
      );
      if (!updated) {
        set({ status: PRODUCT_EDIT_STATUS.NOT_FOUND, confirmation: null });
        return null;
      }
      original = toForm(updated);
      const updatedDraftState = withDraftState(original);
      if (!updatedDraftState.isDraft) lastNonDraftStatus = original.status;
      set({
        status: PRODUCT_EDIT_STATUS.SAVED,
        form: { ...original, images: [...original.images] },
        errors: {},
        confirmation: null,
        isDirty: false,
        updatedAt: updated.updatedAt ?? null,
        formattedUpdatedAt: formatUpdatedAt(updated.updatedAt),
        ...updatedDraftState,
      });
      return updated;
    } catch (error) {
      set({
        status: PRODUCT_EDIT_STATUS.READY,
        confirmation: null,
        error: error?.message || 'The changes could not be saved.',
      });
      return null;
    }
  }

  return {
    state,
    load,
    updateField,
    addImage,
    addImages,
    removeImage,
    moveImage,
    setImageError,
    requestSave,
    requestCancel,
    closeConfirmation,
    confirmSave: () => persist(state.value.form.status),
    confirmWithdraw: () => persist(SELLER_PRODUCT_STATUS.WITHDRAW),
  };
}
