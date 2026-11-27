import { Observable } from '../core/observable.js';

export const COMMENT_MAX_LENGTH = 500;

function errorMessage(error, action) {
  if (error?.code === 'PURCHASE_REQUIRED') return 'You need to purchase this product before you can comment and rate it.';
  if (error?.code === 'COMMENT_ALREADY_EXISTS' || error?.status === 409) return 'You have already submitted a comment and rating for this product.';
  if (error?.code === 'INVALID_RATING') return 'Select a rating from 1 to 5 stars.';
  if (error?.code === 'COMMENT_TOO_LONG') return 'Your comment must be 500 characters or fewer.';
  if (error?.code === 'COMMENT_EMPTY') return 'Write a comment before submitting.';
  if (error?.status === 429) return 'Too many attempts. Please wait a moment before trying again.';
  if (error?.status === 401) return 'Sign in to comment on this product.';
  if (error?.status === 403) return 'You do not have permission to post comments.';
  if (error?.status === 404 || error?.status === 405) return 'Comments are not available yet.';
  return `We could not ${action} comments. Please try again.`;
}

export function createProductCommentsVm(productId, { service, userObservable, onSignIn } = {}) {
  const authenticated = () => Boolean(userObservable?.value);
  const state = new Observable({
    comments: [], draft: '', rating: null, purchaseRequired: false, alreadySubmitted: false, loading: false, busy: false,
    isAuthenticated: authenticated(), authorName: userObservable?.value?.name || 'You',
    loadError: '', error: '', message: '',
    page: 0, limit: 20, total: 0, hasMore: false,
  });
  let disposed = false;
  let submission = 0;
  let loadRevision = 0;
  const userKey = (user) => user ? String(user.externalId ?? user.id) : null;
  const hasOwnComment = (comments) => {
    const user = userObservable?.value;
    return Boolean(user && comments.some(comment => comment.authorId != null
      && [user.id, user.externalId].filter(id => id != null).some(id => String(id) === String(comment.authorId))));
  };
  let currentUser = userKey(userObservable?.value);
  const unsubscribe = userObservable?.subscribe((user) => {
    const nextUser = userKey(user);
    const changed = currentUser !== nextUser;
    currentUser = nextUser;
    if (changed) submission += 1;
    state.set({ ...state.value, isAuthenticated: authenticated(), authorName: user?.name || 'You',
      ...(changed ? { draft: '', rating: null, purchaseRequired: false, alreadySubmitted: hasOwnComment(state.value.comments), busy: false, error: '', message: '' } : {}),
    });
  });

  async function loadPage(page) {
    if (disposed || state.value.loading || state.value.busy) return;
    const request = ++loadRevision;
    state.set({ ...state.value, loading: true, loadError: '' });
    try {
      const result = await service.list(productId, { page, limit: state.value.limit });
      if (!Array.isArray(result?.data) || result.page !== page || !Number.isInteger(result.limit) || result.limit < 1
        || !Number.isInteger(result.total) || result.total < 0) throw new Error('Invalid comments response');
      if (disposed || request !== loadRevision) return;
      const combined = page === 1 ? result.data : [...state.value.comments, ...result.data];
      const comments = [...new Map(combined.map(comment => [String(comment.id), comment])).values()]
        .sort((a, b) => (Date.parse(a.createdAt) || 0) - (Date.parse(b.createdAt) || 0));
      state.set({ ...state.value, comments,
        alreadySubmitted: hasOwnComment(comments) || (page > 1 && state.value.alreadySubmitted), loading: false,
        page: result.page, limit: result.limit, total: result.total,
        hasMore: result.data.length > 0 && result.page * result.limit < result.total,
      });
    } catch (error) {
      if (!disposed && request === loadRevision) state.set({ ...state.value, loading: false, loadError: errorMessage(error, 'load') });
    }
  }

  const load = () => loadPage(1);
  const loadMore = () => {
    if (!state.value.hasMore) return;
    return loadPage(state.value.page + 1);
  };
  const retry = () => state.value.page > 0 ? loadMore() : load();

  function setDraft(value) {
    if (disposed || state.value.busy) return;
    state.set({ ...state.value, draft: String(value).slice(0, COMMENT_MAX_LENGTH), error: '', message: '' });
  }

  function selectRating(rating) {
    if (disposed || state.value.busy || !Number.isInteger(rating) || rating < 1 || rating > 5) return;
    state.set({ ...state.value, rating, error: '', message: '' });
  }

  function cancel() {
    if (disposed || state.value.busy) return;
    state.set({ ...state.value, draft: '', rating: null, error: '', message: '' });
  }

  async function submit() {
    if (disposed || state.value.busy) return false;
    if (!authenticated()) { onSignIn?.(); return false; }
    if (state.value.alreadySubmitted) return false;
    const content = state.value.draft.trim();
    if (!content || content.length > COMMENT_MAX_LENGTH || state.value.loading) return false;
    if (!Number.isInteger(state.value.rating) || state.value.rating < 1 || state.value.rating > 5) {
      state.set({ ...state.value, error: 'Select a rating from 1 to 5 stars.' });
      return false;
    }
    const request = ++submission;
    state.set({ ...state.value, busy: true, error: '', message: '' });
    try {
      const comment = await service.create(productId, { body: content, rating: state.value.rating });
      if (!comment?.id || typeof comment.content !== 'string' || !Number.isInteger(comment.rating) || comment.rating < 1 || comment.rating > 5) throw new Error('Invalid comment response');
      if (disposed || request !== submission) return false;
      const total = state.value.total + 1;
      state.set({ ...state.value, comments: [...state.value.comments, comment], total,
        hasMore: state.value.page > 0 && state.value.page * state.value.limit < total,
        draft: '', rating: null, purchaseRequired: false, alreadySubmitted: true, busy: false, message: 'Your comment and rating have been posted.' });
      return true;
    } catch (error) {
      if (!disposed && request === submission) {
        state.set({ ...state.value, busy: false, purchaseRequired: error?.code === 'PURCHASE_REQUIRED',
          alreadySubmitted: error?.code === 'COMMENT_ALREADY_EXISTS' || error?.status === 409, error: errorMessage(error, 'post') });
        if (error?.status === 401) onSignIn?.();
      }
      return false;
    }
  }

  return { state, load, loadMore, retry, setDraft, selectRating, cancel, submit, signIn: () => onSignIn?.(), dispose() {
    disposed = true;
    submission += 1;
    unsubscribe?.();
  } };
}
