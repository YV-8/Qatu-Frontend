import { SELLER_PRODUCT_STATUS } from '../models/seller-products-model.js';
import { MAX_PRODUCT_IMAGES } from '../models/image-file-model.js';

export { MAX_PRODUCT_IMAGES };

export const MIN_NAME_LENGTH = 2;
export const MAX_NAME_LENGTH = 150;
export const MAX_DESCRIPTION_LENGTH = 1000;
export const MAX_PRODUCT_CATEGORIES = 3;
export const MIN_PRODUCT_PRICE = 1;
export const MAX_PRODUCT_PRICE = 2000;
export const MIN_PRODUCT_STOCK = 1;

export const ESSENTIAL_FIELDS = Object.freeze([
  { field: 'name', label: 'name' },
  { field: 'description', label: 'description' },
  { field: 'price', label: 'price' },
  { field: 'stock', label: 'stock' },
  { field: 'categories', label: 'category' },
  { field: 'images', label: 'image' },
]);

export function normalizeProductName(value) {
  return String(value ?? '')
    .replace(/^\s+/, '')
    .replace(/\s{2,}/g, ' ');
}

export function getMissingEssentialFields(form) {
  return ESSENTIAL_FIELDS.filter(({ field }) => {
    const value = form[field];
    if (Array.isArray(value)) return value.length === 0;
    return String(value ?? '').trim() === '';
  });
}

export function withDraftState(form) {
  const missing = getMissingEssentialFields(form);
  return {
    isDraft: missing.length > 0,
    missingEssentialFields: missing.map(({ field }) => field),
    missingEssentialLabels: missing.map(({ label }) => label),
  };
}

export function validateProductField(field, form) {
  if (field === 'name') {
    const trimmed = String(form.name ?? '').trim();
    if (trimmed && trimmed.length < MIN_NAME_LENGTH) {
      return `The name must be at least ${MIN_NAME_LENGTH} characters long.`;
    }
    if (trimmed.length > MAX_NAME_LENGTH) {
      return `The name cannot exceed ${MAX_NAME_LENGTH} characters.`;
    }
  }
  if (field === 'description') {
    const length = String(form.description ?? '').length;
    if (length > MAX_DESCRIPTION_LENGTH) {
      return `Description cannot exceed ${MAX_DESCRIPTION_LENGTH} characters (${length}/${MAX_DESCRIPTION_LENGTH}).`;
    }
  }
  if (field === 'price') {
    if (
      form.price !== ''
      && (!Number.isFinite(Number(form.price))
        || Number(form.price) < MIN_PRODUCT_PRICE
        || Number(form.price) > MAX_PRODUCT_PRICE)
    ) {
      return `Enter a price between USD ${MIN_PRODUCT_PRICE} and USD ${MAX_PRODUCT_PRICE}.`;
    }
  }
  if (field === 'stock') {
    if (
      form.stock !== ''
      && (!Number.isInteger(Number(form.stock)) || Number(form.stock) < MIN_PRODUCT_STOCK)
    ) {
      return `Enter a whole-number stock value of ${MIN_PRODUCT_STOCK} or more.`;
    }
  }
  if (field === 'categories') {
    if (Array.isArray(form.categories) && form.categories.length > MAX_PRODUCT_CATEGORIES) {
      return `A maximum of ${MAX_PRODUCT_CATEGORIES} categories are allowed.`;
    }
  }
  if (field === 'images') {
    if (Array.isArray(form.images) && form.images.length > MAX_PRODUCT_IMAGES) {
      return `A maximum of ${MAX_PRODUCT_IMAGES} images are allowed.`;
    }
  }
  if (field === 'status') {
    if (!Object.values(SELLER_PRODUCT_STATUS).includes(form.status)) {
      return 'Select a valid status.';
    }
  }
  return null;
}

export function validateProductForm(form) {
  const errors = {};
  ['name', 'description', 'price', 'stock', 'categories', 'images', 'status'].forEach((field) => {
    const message = validateProductField(field, form);
    if (message) errors[field] = message;
  });
  return errors;
}

