import './comments-control.css';

/** Presentation only: emits user actions and renders state supplied by the ViewModel. */
export function createCommentsControl({ onInput, onSubmit, onCancel, onRetry } = {}) {
  const element = document.createElement('section');
  element.className = 'comments';
  element.setAttribute('aria-label', 'Product comments');
  element.innerHTML = `
    <h2>Comments <span data-count></span></h2>
    <p class="comments__intro">Have a question about this product? Ask here.</p>
    <form class="comments__composer">
      <span class="comments__avatar" data-avatar aria-hidden="true"></span>
      <div class="comments__field">
        <label for="product-comment">Add a comment</label>
        <textarea id="product-comment" rows="2" maxlength="500" placeholder="Ask a question or add a comment…" aria-describedby="comment-counter"></textarea>
        <div class="comments__actions">
          <span id="comment-counter" data-counter>0 / 500</span>
          <button type="button" data-cancel>Cancel</button>
          <button type="submit" class="comments__primary" data-submit>Comment</button>
        </div>
      </div>
    </form>
    <p data-status role="status" aria-live="polite"></p>
    <div class="comments__unavailable" data-load-error role="status" hidden>
      <svg class="comments__state-icon" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
        <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H8l-4 3V11.5a8 8 0 1 1 16 0Z" />
        <path d="M8 10h8M8 14h5" />
      </svg>
      <h3>Comments are temporarily unavailable</h3>
      <span></span>
      <button type="button" data-retry>Try again</button>
    </div>
    <p class="comments__error" data-error role="alert"></p>
    <p data-empty>No comments yet. Start the conversation.</p>
    <ul class="comments__list" data-list aria-label="Comments"></ul>
  `;
  const find = (selector) => element.querySelector(selector);
  const input = find('textarea');
  const list = find('[data-list]');
  let renderedComments;
  input.addEventListener('input', () => onInput?.(input.value));
  element.querySelector('form').addEventListener('submit', (event) => { event.preventDefault(); onSubmit?.(); });
  find('[data-cancel]').addEventListener('click', () => { onCancel?.(); input.focus(); });
  find('[data-retry]').addEventListener('click', () => onRetry?.());

  function update(state) {
    find('[data-count]').textContent = `(${state.comments.length})`;
    find('[data-avatar]').textContent = state.isAuthenticated ? state.authorName.slice(0, 1).toUpperCase() : '?';
    if (input.value !== state.draft) input.value = state.draft;
    input.disabled = state.busy;
    find('[data-counter]').textContent = `${state.draft.length} / 500`;
    find('[data-submit]').textContent = state.busy ? 'Posting…' : state.isAuthenticated ? 'Comment' : 'Sign in to comment';
    find('[data-submit]').disabled = state.busy || (state.isAuthenticated && (state.loading || !state.draft.trim()));
    find('[data-cancel]').disabled = state.busy || !state.draft;
    find('[data-status]').textContent = state.loading ? 'Loading comments…' : state.message;
    find('[data-error]').textContent = state.error;
    find('[data-load-error]').hidden = !state.loadError;
    find('[data-load-error] span').textContent = state.loadError ? 'We can’t load the conversation right now. Please try again later.' : '';
    find('[data-retry]').disabled = state.loading;
    find('[data-empty]').hidden = state.loading || Boolean(state.loadError) || state.comments.length > 0;
    list.setAttribute('aria-busy', String(state.loading));
    if (renderedComments === state.comments) return;
    renderedComments = state.comments;
    list.replaceChildren(...state.comments.map((comment) => {
      const item = document.createElement('li');
      const avatar = document.createElement('span');
      avatar.className = 'comments__avatar';
      avatar.setAttribute('aria-hidden', 'true');
      avatar.textContent = (comment.authorName || 'User').slice(0, 1).toUpperCase();
      const body = document.createElement('div');
      const author = document.createElement('strong');
      author.textContent = comment.authorName || 'User';
      const text = document.createElement('p');
      text.className = 'comments__text';
      text.textContent = comment.content;
      body.append(author, text);
      item.append(avatar, body);
      return item;
    }));
  }
  return { element, update };
}
