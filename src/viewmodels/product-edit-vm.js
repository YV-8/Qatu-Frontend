import { Observable } from '../core/observable.js';
import {
  SELLER_PRODUCT_STATUS,
  sellerProductsModel,
} from '../models/seller-products-model.js';
import {
  MAX_DESCRIPTION_LENGTH,
  MAX_PRODUCT_CATEGORIES,
  MAX_PRODUCT_IMAGES,
  MAX_PRODUCT_PRICE,
  MIN_PRODUCT_PRICE,
  MIN_PRODUCT_STOCK,
  normalizeProductName,
  validateProductField,
  validateProductForm,
  withDraftState,
} from '../utils/product-validation.js';
import { isPersistedImageUrl } from '../models/image-file-model.js';
import { imageStorageModel } from '../models/image-storage-model.js';
import { createProductImageWorkflow } from './product-image-workflow.js';

export {
  MAX_DESCRIPTION_LENGTH,
  MAX_PRODUCT_CATEGORIES,
  MAX_PRODUCT_IMAGES,
  MAX_PRODUCT_PRICE,
  MIN_PRODUCT_PRICE,
  MIN_PRODUCT_STOCK,
};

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

export function createProductEditVm({
  model = sellerProductsModel,
  storageModel = imageStorageModel,
} = {}) {
  let original = emptyForm();
  let lastNonDraftStatus = SELLER_PRODUCT_STATUS.WITHDRAW;
  const imageWorkflow = createProductImageWorkflow(storageModel);
  const initialDraftState = withDraftState(emptyForm());
  const state = new Observable({
    status: PRODUCT_EDIT_STATUS.LOADING,
    productId: null,
    form: emptyForm(),
    errors: {},
    confirmation: null,
    error: null,
    isDirty: false,
    saveProgress: null,
    removedImages: [],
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
      let categories = [...PRODUCT_CATEGORIES];
      if (typeof model.listCategories === 'function') {
        const remoteCategories = await model.listCategories();
        if (Array.isArray(remoteCategories) && remoteCategories.length > 0) {
          categories = remoteCategories;
        }
      }
      const product = await model.getById(productId);
      if (!product) {
        set({ status: PRODUCT_EDIT_STATUS.NOT_FOUND });
        return;
      }
      original = toForm(product);
      const mergedCategories = Array.from(new Set([...categories, ...original.categories]));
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
        categoryOptions: mergedCategories,
        form: { ...original, images: [...original.images] },
        errors: {},
        isDirty: false,
        removedImages: [],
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
    const fieldError = validateProductField(field, form);
    if (fieldError) errors[field] = fieldError;
    else delete errors[field];
    set({
      form,
      errors,
      isDirty: JSON.stringify(form) !== JSON.stringify(original),
      error: null,
      ...draftState,
    });
  }

  function addCategory(category) {
    if (!category || state.value.form.categories.includes(category)) return;
    if (state.value.form.categories.length >= MAX_PRODUCT_CATEGORIES) {
      set({
        errors: {
          ...state.value.errors,
          categories: `A maximum of ${MAX_PRODUCT_CATEGORIES} categories are allowed.`,
        },
      });
      return;
    }
    updateField('categories', [...state.value.form.categories, category]);
  }

  function removeCategory(category) {
    updateField(
      'categories',
      state.value.form.categories.filter((item) => item !== category),
    );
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

  function selectImages(files) {
    const result = imageWorkflow.stage(files, state.value.form.images);
    if (result.previews.length) addImages(result.previews);
    setImageError(result.error);
    return result;
  }

  function removeImage(index) {
    const source = state.value.form.images[index];
    imageWorkflow.remove(source);
    const removedImages = storageModel.isManagedImageUrl(source) || isPersistedImageUrl(source)
      ? [...state.value.removedImages, { source, index }]
      : state.value.removedImages;
    updateField('images', state.value.form.images.filter((_, itemIndex) => itemIndex !== index));
    set({ removedImages });
  }

  function undoRemoveImage() {
    if (!state.value.removedImages.length) return false;
    if (state.value.form.images.length >= MAX_PRODUCT_IMAGES) {
      setImageError(`Remove another image before restoring. A maximum of ${MAX_PRODUCT_IMAGES} images are allowed.`);
      return false;
    }

    const removedImages = [...state.value.removedImages];
    const restored = removedImages.pop();
    const images = [...state.value.form.images];
    images.splice(Math.min(restored.index, images.length), 0, restored.source);
    updateField('images', images);
    set({ removedImages });
    setImageError('');
    return true;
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
    const errors = validateProductForm(state.value.form);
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
    set({
      status: PRODUCT_EDIT_STATUS.SAVING,
      error: null,
      saveProgress: 'Preparing product images…',
    });
    try {
      const draftState = withDraftState(state.value.form);
      const finalStatus = draftState.isDraft
        ? SELLER_PRODUCT_STATUS.DRAFT
        : (status === SELLER_PRODUCT_STATUS.DRAFT ? lastNonDraftStatus : status);
      const uploadedImages = await imageWorkflow.resolve(
        state.value.form.images,
        ({ current, total }) => set({
          saveProgress: `Uploading image ${current} of ${total}…`,
        }),
      );
      const formWithUrls = { ...state.value.form, images: uploadedImages };
      set({
        saveProgress: 'Saving product information…',
      });
      const updated = await model.update(
        state.value.productId,
        buildPayload(formWithUrls, finalStatus),
      );
      if (!updated) {
        await imageWorkflow.rollbackUploads();
        set({
          status: PRODUCT_EDIT_STATUS.NOT_FOUND,
          confirmation: null,
          saveProgress: null,
        });
        return null;
      }
      imageWorkflow.commit();
      const discardedManagedImages = state.value.removedImages
        .map(({ source }) => source)
        .filter((source) => storageModel.isManagedImageUrl(source));
      if (discardedManagedImages.length) {
        set({ saveProgress: 'Removing discarded images…' });
        try {
          await storageModel.removeImages(discardedManagedImages);
        } catch (cleanupError) {
          original = toForm(updated);
          set({
            status: PRODUCT_EDIT_STATUS.READY,
            form: { ...original, images: [...original.images] },
            confirmation: null,
            isDirty: true,
            error: `The product was saved, but discarded images could not be removed: ${cleanupError.message}`,
            saveProgress: null,
          });
          return null;
        }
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
        removedImages: [],
        updatedAt: updated.updatedAt ?? null,
        formattedUpdatedAt: formatUpdatedAt(updated.updatedAt),
        saveProgress: null,
        ...updatedDraftState,
      });
      return updated;
    } catch (error) {
      let cleanupMessage = '';
      try {
        await imageWorkflow.rollbackUploads();
      } catch (cleanupError) {
        cleanupMessage = ` Newly uploaded images could not be cleaned up: ${cleanupError.message}`;
      }
      const backendDetails = error?.data?.details ?? error?.data?.Details;
      const mappedErrors = { ...state.value.errors };
      if (Array.isArray(backendDetails)) {
        backendDetails.forEach((detail) => {
          const rawField = String(detail?.field ?? detail?.Field ?? '');
          const normalized = rawField.charAt(0).toLowerCase() + rawField.slice(1);
          const field = normalized === 'stockQuantity'
            ? 'stock'
            : (normalized === 'categoryIds' ? 'categories' : normalized);
          const issue = detail?.issue ?? detail?.Issue ?? detail?.message ?? detail?.Message;
          if (field && issue) {
            mappedErrors[field] = issue;
          }
        });
      }
      set({
        status: PRODUCT_EDIT_STATUS.READY,
        confirmation: null,
        errors: mappedErrors,
        error: `${error?.message || 'The changes could not be saved.'}${cleanupMessage}`,
        saveProgress: null,
      });
      return null;
    }
  }

  return {
    state,
    load,
    updateField,
    addCategory,
    removeCategory,
    addImage,
    addImages,
    selectImages,
    removeImage,
    undoRemoveImage,
    moveImage,
    setImageError,
    requestSave,
    requestCancel,
    closeConfirmation,
    confirmSave: () => persist(state.value.form.status),
    confirmWithdraw: () => persist(SELLER_PRODUCT_STATUS.WITHDRAW),
    dispose: imageWorkflow.dispose,
  };
}
