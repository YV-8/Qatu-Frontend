import { Observable } from '../core/observable.js';
import { productRatingService } from '../models/product-rating-service.js';

function errorMessage(error) {
  if (error?.status === 401) return 'Sign in to rate this product.';
  if (error?.status === 403) return 'You do not have permission to rate this product.';
  if (error?.status === 404 || error?.status === 405) return 'The rating service is not available yet.';
  return error?.data?.detail || error?.data?.message || error?.message || 'We could not update your rating. Please try again.';
}

export function createProductRatingVm(product, {
  service = productRatingService,
  canRate = true,
  userObservable,
  onSignIn,
} = {}) {
  const isAuthenticated = () => !userObservable || Boolean(userObservable.value);
  const state = new Observable({
    canRate,
    isAuthenticated: isAuthenticated(),
    average: product.rating ?? 0,
    count: product.ratingCount ?? 0,
    rating: null,
    busy: false,
    error: '',
    message: '',
  });
  let revision = 0;
  let loaded = false;
  let opened = false;

  async function load() {
    opened = true;
    if (!canRate || !isAuthenticated() || loaded) return;
    loaded = true;
    const request = ++revision;
    try {
      const result = await service.get(product.id);
      if (request !== revision) return;
      state.set({ ...state.value, rating: result?.rating ?? null });
    } catch (error) {
      if (request === revision) state.set({ ...state.value, error: errorMessage(error) });
    }
  }

  async function submit(rating) {
    if (!canRate || state.value.busy) return false;
    if (!isAuthenticated()) {
      onSignIn?.();
      return false;
    }
    if (rating !== null && (!Number.isInteger(rating) || rating < 1 || rating > 5)) return false;
    const request = ++revision;
    state.set({ ...state.value, busy: true, error: '', message: '' });
    try {
      const result = rating === null
        ? await service.remove(product.id)
        : await service.save(product.id, rating);
      // Use the server summary; never fabricate an average if the API rejects a vote.
      if (!Number.isFinite(result?.averageRating) || !Number.isInteger(result?.ratingCount)) {
        throw new Error('We could not confirm the rating summary. Please refresh the product.');
      }
      if (request !== revision) return false;
      state.set({
        ...state.value,
        average: result.averageRating,
        count: result.ratingCount,
        rating,
        busy: false,
        error: '',
        message: rating === null ? 'Rating deleted.' : 'Rating saved.',
      });
      return true;
    } catch (error) {
      if (request === revision) state.set({ ...state.value, busy: false, error: errorMessage(error) });
      return false;
    }
  }

  function reset() {
    revision += 1;
    loaded = false;
    state.set({ ...state.value, isAuthenticated: isAuthenticated(), rating: null, busy: false, error: '', message: '' });
  }

  const userKey = (user) => user ? String(user.externalId ?? user.id) : null;
  let currentUserKey = userKey(userObservable?.value);
  const unsubscribeUser = userObservable?.subscribe((user) => {
    const nextUserKey = userKey(user);
    if (currentUserKey === nextUserKey) return;
    currentUserKey = nextUserKey;
    reset();
    if (opened) load();
  });

  function dispose() {
    revision += 1;
    unsubscribeUser?.();
  }

  return { state, load, submit, reset, dispose };
}
