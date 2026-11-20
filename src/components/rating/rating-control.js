import './rating-control.css';

export function createRatingControl({ onSelect, onOpen } = {}) {
  const element = document.createElement('div');
  element.className = 'rating-control';
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'rating-control__trigger';
  trigger.setAttribute('aria-expanded', 'false');
  const panel = document.createElement('div');
  panel.className = 'rating-control__panel';
  panel.hidden = true;
  const title = document.createElement('p');
  title.textContent = 'Your rating';
  const stars = document.createElement('div');
  stars.className = 'rating-control__stars';
  stars.setAttribute('role', 'group');
  stars.setAttribute('aria-label', 'Select 1 to 5 stars');
  const message = document.createElement('p');
  message.className = 'rating-control__message';
  message.setAttribute('role', 'status');
  const error = document.createElement('p');
  error.className = 'rating-control__error';
  error.setAttribute('role', 'alert');
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'rating-control__remove';
  remove.textContent = 'Delete my rating';
  const buttons = [];
  let pinned = false;
  let currentState = {};

  function preview(value) {
    buttons.forEach((button, index) => { button.textContent = index < value ? '★' : '☆'; });
  }
  function open() {
    panel.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    onOpen?.();
  }
  function close() {
    if (currentState.busy) return;
    panel.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    preview(currentState.rating);
  }
  for (let value = 1; value <= 5; value += 1) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'rating-control__star';
    button.setAttribute('aria-label', `${value} ${value === 1 ? 'star' : 'stars'}`);
    button.addEventListener('pointerenter', () => preview(value));
    button.addEventListener('focus', () => preview(value));
    button.addEventListener('click', () => onSelect?.(value));
    buttons.push(button);
    stars.append(button);
  }
  stars.addEventListener('pointerleave', () => preview(currentState.rating));
  stars.addEventListener('focusout', () => preview(currentState.rating));
  remove.addEventListener('click', () => onSelect?.(null));
  element.addEventListener('pointerenter', open);
  element.addEventListener('pointerleave', () => {
    if (!pinned && !element.contains(document.activeElement)) close();
  });
  element.addEventListener('focusout', (event) => {
    if (!element.contains(event.relatedTarget)) { pinned = false; close(); }
  });
  trigger.addEventListener('click', () => {
    pinned = !pinned;
    if (pinned) open(); else close();
  });
  element.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      pinned = false;
      close();
      trigger.focus();
    }
  });
  panel.append(title, stars, remove, message, error);
  element.append(trigger, panel);
  function update(state) {
    currentState = state;
    trigger.textContent = `${Math.min(5, Math.max(0, Number(state.average) || 0)).toFixed(1)} ★ · ${state.count} ${state.count === 1 ? 'rating' : 'ratings'}`;
    trigger.setAttribute('aria-label', `${trigger.textContent}. Open rating options`);
    panel.setAttribute('aria-busy', String(state.busy));
    preview(state.rating);
    buttons.forEach((button, index) => {
      button.disabled = state.busy || state.canRate === false;
      button.setAttribute('aria-pressed', String(index + 1 === state.rating));
    });
    remove.hidden = state.rating === null || state.isAuthenticated === false;
    remove.disabled = state.busy || state.canRate === false;
    message.textContent = state.canRate === false ? 'You cannot rate your own product.'
      : state.busy ? 'Updating rating…' : state.message;
    error.textContent = state.error;
  }
  return { element, update };
}
