import {
  MAX_IMAGE_BYTES,
  MAX_PRODUCT_IMAGES,
  validateImageFile,
} from '../models/image-file-model.js';

export { MAX_IMAGE_BYTES };

export function createProductImageWorkflow(storageModel) {
  const pendingFiles = new Map();
  let uploadedUrls = [];

  function stage(files, currentImages) {
    const candidates = files.filter(Boolean);
    const available = Math.max(0, MAX_PRODUCT_IMAGES - currentImages.length);
    const validFiles = [];
    const errors = [];

    candidates.forEach((file) => {
      const error = validateImageFile(file);
      if (error) {
        errors.push(error);
        return;
      }
      validFiles.push(file);
    });

    const accepted = [];
    validFiles.slice(0, available).forEach((file) => {
      const previewUrl = URL.createObjectURL(file);
      pendingFiles.set(previewUrl, file);
      accepted.push(previewUrl);
    });

    if (validFiles.length > available) {
      errors.push(`Only ${MAX_PRODUCT_IMAGES} images are allowed per product.`);
    }

    return {
      previews: accepted,
      error: [...new Set(errors)].join(' '),
    };
  }

  function remove(source) {
    if (!pendingFiles.has(source)) return;
    URL.revokeObjectURL(source);
    pendingFiles.delete(source);
  }

  async function resolve(images, onProgress) {
    const pendingSources = images.filter((source) => pendingFiles.has(source));
    if (!pendingSources.length) return [...images];
    const files = pendingSources.map((source) => pendingFiles.get(source));
    const urls = await storageModel.uploadProductImages(files, { onProgress });
    uploadedUrls = [...uploadedUrls, ...urls];
    const replacements = new Map(
      pendingSources.map((source, index) => [source, urls[index]]),
    );
    return images.map((source) => replacements.get(source) ?? source);
  }

  async function rollbackUploads() {
    if (!uploadedUrls.length) return;
    await storageModel.removeImages(uploadedUrls);
    uploadedUrls = [];
  }

  function commit() {
    [...pendingFiles.keys()].forEach((source) => URL.revokeObjectURL(source));
    pendingFiles.clear();
    uploadedUrls = [];
  }

  return {
    stage,
    remove,
    resolve,
    rollbackUploads,
    commit,
    dispose: commit,
  };
}
