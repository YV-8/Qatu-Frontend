import { Observable } from '../core/observable.js';
import {
  SELLER_PRODUCT_STATUS,
  sellerProductsModel,
} from '../models/seller-products-model.js';
import {
  PRODUCT_CATEGORIES,
  PRODUCT_STATUS_OPTIONS,
} from './product-edit-vm.js';
import {
  MAX_DESCRIPTION_LENGTH,
  MAX_PRODUCT_CATEGORIES,
  MAX_PRODUCT_IMAGES,
  normalizeProductName,
  validateProductField,
  validateProductForm,
  withDraftState,
} from '../utils/product-validation.js';
import { createProductImageWorkflow } from './product-image-workflow.js';
import { imageStorageModel } from '../models/image-storage-model.js';

export { MAX_DESCRIPTION_LENGTH, MAX_PRODUCT_CATEGORIES };

export const PRODUCT_CREATE_STATUS = Object.freeze({
  READY: 'ready',
  SAVING: 'saving',
  SAVED: 'saved',
  ERROR: 'error',
});

const emptyForm = () => ({
  name: '',
  description: '',
  price: '',
  stock: '',
  images: [],
  categories: [],
  status: SELLER_PRODUCT_STATUS.DRAFT,
});

function buildPayload(form, status = form.status) {
  return {
    name: form.name.trim() || 'Untitled product',
    description: form.description.trim(),
    price: form.price === '' ? null : Number(form.price),
    stock: form.stock === '' ? null : Number(form.stock),
    images: [...form.images],
    category: [...form.categories],
    status,
  };
}

export function createProductCreateVm({
  model = sellerProductsModel,
  storageModel = imageStorageModel,
} = {}) {
  const initialForm = emptyForm();
  const initialDraftState = withDraftState(initialForm);
  let manualWithdraw = false;
  const imageWorkflow = createProductImageWorkflow(storageModel);

  const state = new Observable({
    status: PRODUCT_CREATE_STATUS.READY,
    form: initialForm,
    errors: {},
    confirmation: null,
    error: null,
    isDirty: false,
    saveProgress: null,
    categoryOptions: PRODUCT_CATEGORIES,
    statusOptions: PRODUCT_STATUS_OPTIONS,
    ...initialDraftState,
  });

  function set(next) {
    state.set({ ...state.value, ...next });
  }

  if (typeof model.listCategories === 'function') {
    model.listCategories().then((categories) => {
      if (Array.isArray(categories) && categories.length > 0) {
        set({ categoryOptions: categories });
      }
    });
  }

  function resolveAutoStatus(form, draftState) {
    if (manualWithdraw) {
      return SELLER_PRODUCT_STATUS.WITHDRAW;
    }
    return draftState.isDraft
      ? SELLER_PRODUCT_STATUS.DRAFT
      : SELLER_PRODUCT_STATUS.PUBLISHED;
  }

  function updateField(field, value) {
    if (!(field in state.value.form)) return;
    const normalizedValue = field === 'name' ? normalizeProductName(value) : value;
    let form = { ...state.value.form, [field]: normalizedValue };

    if (field === 'status') {
      manualWithdraw = normalizedValue === SELLER_PRODUCT_STATUS.WITHDRAW;
    }

    const draftState = withDraftState(form);
    const resolvedStatus = field === 'status' && !manualWithdraw
      ? (draftState.isDraft ? SELLER_PRODUCT_STATUS.DRAFT : normalizedValue)
      : resolveAutoStatus(form, draftState);

    form = {
      ...form,
      status: resolvedStatus,
    };

    const errors = { ...state.value.errors };
    const fieldError = validateProductField(field, form);
    if (fieldError) errors[field] = fieldError;
    else delete errors[field];

    set({
      form,
      errors,
      isDirty: JSON.stringify(form) !== JSON.stringify(emptyForm()),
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
    imageWorkflow.remove(state.value.form.images[index]);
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
    const errors = validateProductForm(state.value.form);
    if (Object.keys(errors).length) {
      set({ errors, error: 'Review the highlighted fields before saving.' });
      return false;
    }
    set({ confirmation: 'save', error: null });
    return true;
  }

  function requestCancel() {
    const errors = validateProductForm(state.value.form);
    if (Object.keys(errors).length) {
      set({ errors, error: 'Review the highlighted fields before saving.' });
      return false;
    }
    set({ confirmation: 'withdraw', error: null });
    return true;
  }

  function closeConfirmation() {
    if (state.value.status === PRODUCT_CREATE_STATUS.SAVING) return;
    set({ confirmation: null });
  }

  async function persist(requestedStatus) {
    set({
      status: PRODUCT_CREATE_STATUS.SAVING,
      error: null,
      saveProgress: 'Preparing product images…',
    });
    try {
      const draftState = withDraftState(state.value.form);
      const finalStatus = requestedStatus === SELLER_PRODUCT_STATUS.WITHDRAW
        ? SELLER_PRODUCT_STATUS.WITHDRAW
        : (draftState.isDraft ? SELLER_PRODUCT_STATUS.DRAFT : SELLER_PRODUCT_STATUS.PUBLISHED);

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

      const created = await model.create(buildPayload(formWithUrls, finalStatus));
      imageWorkflow.commit();
      set({
        status: PRODUCT_CREATE_STATUS.SAVED,
        form: formWithUrls,
        errors: {},
        confirmation: null,
        isDirty: false,
        saveProgress: null,
      });
      return created;
    } catch (error) {
      let cleanupMessage = '';
      try {
        await imageWorkflow.rollbackUploads();
      } catch (cleanupError) {
        cleanupMessage = ` Uploaded images could not be cleaned up: ${cleanupError.message}`;
      }
      const backendDetails =
        error?.data?.details
        ?? error?.data?.Details
        ?? error?.data?.errors
        ?? error?.data?.Errors
        ?? null;
      const mappedErrors = { ...state.value.errors };
      const fieldMap = {
        name: 'name',
        description: 'description',
        price: 'price',
        stockQuantity: 'stock',
        stock: 'stock',
        categoryIds: 'categories',
        categories: 'categories',
        images: 'images',
      };
      if (Array.isArray(backendDetails)) {
        backendDetails.forEach((item) => {
          const rawField = String(item?.field ?? item?.Field ?? '');
          const targetField = fieldMap[rawField] ?? fieldMap[rawField.charAt(0).toLowerCase() + rawField.slice(1)];
          const detailMsg = item?.message ?? item?.Message ?? item?.issue ?? item?.Issue;
          if (targetField && detailMsg) {
            mappedErrors[targetField] = String(detailMsg);
          }
        });
      } else if (backendDetails && typeof backendDetails === 'object') {
        Object.entries(backendDetails).forEach(([key, value]) => {
          const targetField = fieldMap[key] ?? fieldMap[key.charAt(0).toLowerCase() + key.slice(1)];
          if (targetField) {
            mappedErrors[targetField] = Array.isArray(value) ? value.join(' ') : String(value);
          }
        });
      }
      set({
        status: PRODUCT_CREATE_STATUS.READY,
        confirmation: null,
        errors: mappedErrors,
        error: `${error?.message || 'The product could not be created.'}${cleanupMessage}`,
        saveProgress: null,
      });
      return null;
    }
  }

  return {
    state,
    updateField,
    addCategory,
    removeCategory,
    addImage,
    addImages,
    selectImages,
    removeImage,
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
