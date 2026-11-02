import './seller-products-view.css';
import { SELLER_PRODUCTS_STATUS } from '../../viewmodels/seller-products-vm.js';

const icons = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  warning: '<path d="M10.3 3.6 2.7 17a2 2 0 0 0 1.8 3h15a2 2 0 0 0 1.8-3L13.7 3.6a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5"/>',
  box: '<path d="m21 8-9 5-9-5M3 8l9-5 9 5v9l-9 5-9-5Z"/><path d="M12 13v9"/>',
};

function icon(name, size = 20) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}

export function renderSellerProducts(root, vm) {
  const page = document.createElement('main');
  page.className = 'seller-products';
  page.innerHTML = `
    <header class="seller-products__header">
      <div>
        <p class="seller-products__eyebrow">Panel del vendedor</p>
        <h1>Mis productos</h1>
        <p class="seller-products__intro">Administra tus publicaciones desde un solo lugar.</p>
      </div>
      <a class="seller-products__add" href="/seller/products/new">
        ${icon('plus')}
        <span>Añadir producto</span>
      </a>
    </header>
    <section class="seller-products__summary" aria-label="Resumen por estado" data-summary></section>
    <div data-notice></div>
    <div data-error></div>
    <div data-filter></div>
    <section class="seller-products__content" aria-live="polite" data-content></section>
    <div data-confirmation></div>
  `;
  root.replaceChildren(page);

  const summary = page.querySelector('[data-summary]');
  const notice = page.querySelector('[data-notice]');
  const error = page.querySelector('[data-error]');
  const filter = page.querySelector('[data-filter]');
  const content = page.querySelector('[data-content]');
  const confirmation = page.querySelector('[data-confirmation]');

  function renderSummary(items) {
    summary.replaceChildren(...items.map((item) => {
      const card = document.createElement('article');
      card.className = `seller-products__stat seller-products__stat--${item.tone}`;
      const label = document.createElement('p');
      label.textContent = item.label;
      const count = document.createElement('strong');
      count.textContent = String(item.count);
      card.append(label, count);
      return card;
    }));
  }

  function renderNotice(visible) {
    if (!visible) {
      notice.replaceChildren();
      return;
    }
    const alert = document.createElement('aside');
    alert.className = 'seller-products__notice';
    alert.setAttribute('role', 'alert');
    alert.innerHTML = `${icon('warning')}<div><strong>Hay productos retirados</strong><p>Revisa los productos en estado Withdraw. No están visibles para los compradores.</p></div>`;
    notice.replaceChildren(alert);
  }

  function renderError(message, fullPage = false) {
    if (!message) {
      error.replaceChildren();
      return;
    }
    const alert = document.createElement('div');
    alert.className = 'seller-products__error';
    alert.setAttribute('role', 'alert');
    const text = document.createElement('p');
    text.textContent = message;
    alert.append(text);
    if (fullPage) {
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.textContent = 'Reintentar';
      retry.addEventListener('click', vm.retry);
      alert.append(retry);
    }
    error.replaceChildren(alert);
  }

  function renderFilter(filters, selectedStatus) {
    const toolbar = document.createElement('div');
    toolbar.className = 'seller-products__filter';
    const label = document.createElement('label');
    label.htmlFor = 'seller-product-status';
    label.textContent = 'Filtrar por estado';
    const select = document.createElement('select');
    select.id = 'seller-product-status';
    select.setAttribute('aria-label', 'Filtrar productos por estado');
    filters.forEach((item) => {
      const option = document.createElement('option');
      option.value = item.value;
      option.textContent = `${item.label} (${item.count})`;
      option.selected = item.value === selectedStatus;
      select.append(option);
    });
    select.addEventListener('change', (event) => vm.setStatusFilter(event.target.value));
    toolbar.append(label, select);
    filter.replaceChildren(toolbar);
  }

  function renderLoading() {
    const list = document.createElement('div');
    list.className = 'seller-products__list';
    for (let index = 0; index < 4; index += 1) {
      const item = document.createElement('div');
      item.className = 'seller-products__skeleton';
      item.setAttribute('aria-hidden', 'true');
      item.innerHTML = '<span></span><div><i></i><i></i><i></i></div>';
      list.append(item);
    }
    const status = document.createElement('span');
    status.className = 'sr-only';
    status.textContent = 'Cargando productos…';
    list.append(status);
    content.replaceChildren(list);
  }

  function renderEmpty() {
    const empty = document.createElement('div');
    empty.className = 'seller-products__empty';
    empty.innerHTML = `${icon('box', 32)}<h2>Aún no tienes productos</h2><p>Crea tu primera publicación para comenzar a vender.</p><a href="/seller/products/new">Añadir producto</a>`;
    content.replaceChildren(empty);
  }

  function renderFilteredEmpty(selectedStatus, filters) {
    const selectedFilter = filters.find((item) => item.value === selectedStatus);
    const empty = document.createElement('div');
    empty.className = 'seller-products__empty seller-products__empty--filtered';
    empty.innerHTML = `${icon('box', 32)}<h2>No hay productos en este estado</h2>`;
    const message = document.createElement('p');
    message.textContent = `No tienes productos con estado ${selectedFilter?.label ?? ''}.`;
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.textContent = 'Ver todos los productos';
    clear.addEventListener('click', () => vm.setStatusFilter('all'));
    empty.append(message, clear);
    content.replaceChildren(empty);
  }

  function createProduct(product) {
    const article = document.createElement('article');
    article.className = 'seller-product';

    const image = document.createElement('img');
    image.className = 'seller-product__image';
    image.src = product.photo;
    image.alt = '';
    image.loading = 'lazy';

    const info = document.createElement('div');
    info.className = 'seller-product__info';
    const headingRow = document.createElement('div');
    headingRow.className = 'seller-product__heading';
    const titleGroup = document.createElement('div');
    const title = document.createElement('h2');
    title.textContent = product.name;
    const metadata = document.createElement('p');
    metadata.textContent = `${product.category} · ${product.id}`;
    titleGroup.append(title, metadata);
    const badge = document.createElement('span');
    badge.className = `seller-product__badge seller-product__badge--${product.statusTone}`;
    badge.textContent = product.statusLabel;
    headingRow.append(titleGroup, badge);

    const details = document.createElement('dl');
    details.className = 'seller-product__details';
    const detailItems = [
      ['Precio', product.formattedPrice],
      ['Stock', `${product.stock} unidades`],
      ['Actualizado', product.formattedDate],
    ];
    detailItems.forEach(([term, value]) => {
      const wrapper = document.createElement('div');
      const dt = document.createElement('dt');
      dt.textContent = term;
      const dd = document.createElement('dd');
      dd.textContent = value;
      wrapper.append(dt, dd);
      details.append(wrapper);
    });
    info.append(headingRow, details);

    const actions = document.createElement('div');
    actions.className = 'seller-product__actions';
    const edit = document.createElement('a');
    edit.href = product.editHref;
    edit.className = 'seller-product__edit';
    edit.innerHTML = `${icon('edit', 18)}<span>Editar</span>`;
    edit.setAttribute('aria-label', `Editar ${product.name}`);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'seller-product__delete';
    remove.innerHTML = `${icon('trash', 18)}<span>Eliminar</span>`;
    remove.setAttribute('aria-label', `Eliminar ${product.name}`);
    remove.addEventListener('click', () => vm.requestDelete(product.id));
    actions.append(edit, remove);

    article.append(image, info, actions);
    return article;
  }

  function renderProducts(products, visibleTotal, total, selectedStatus, filters) {
    const heading = document.createElement('div');
    heading.className = 'seller-products__list-heading';
    const title = document.createElement('h2');
    title.textContent = 'Todos los productos';
    const count = document.createElement('p');
    const selectedFilter = filters.find((item) => item.value === selectedStatus);
    count.textContent = selectedStatus === 'all'
      ? (total === 1 ? '1 producto' : `${total} productos`)
      : `${visibleTotal} de ${total} · ${selectedFilter?.label ?? ''}`;
    heading.append(title, count);
    const list = document.createElement('div');
    list.className = 'seller-products__list';
    list.append(...products.map(createProduct));
    content.replaceChildren(heading, list);
  }

  function renderConfirmation(product, isDeleting) {
    if (!product) {
      confirmation.replaceChildren();
      return;
    }
    const backdrop = document.createElement('div');
    backdrop.className = 'seller-products__backdrop';
    const dialog = document.createElement('section');
    dialog.className = 'seller-products__dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'delete-product-title');
    const title = document.createElement('h2');
    title.id = 'delete-product-title';
    title.textContent = '¿Eliminar producto?';
    const message = document.createElement('p');
    message.textContent = `“${product.name}” se eliminará de tu lista. Esta acción no se puede deshacer.`;
    const actions = document.createElement('div');
    actions.className = 'seller-products__dialog-actions';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'seller-products__cancel';
    cancel.textContent = 'Cancelar';
    cancel.disabled = isDeleting;
    cancel.addEventListener('click', vm.cancelDelete);
    const confirm = document.createElement('button');
    confirm.type = 'button';
    confirm.className = 'seller-products__confirm';
    confirm.textContent = isDeleting ? 'Eliminando…' : 'Sí, eliminar';
    confirm.disabled = isDeleting;
    confirm.addEventListener('click', vm.confirmDelete);
    actions.append(cancel, confirm);
    dialog.append(title, message, actions);
    backdrop.append(dialog);
    confirmation.replaceChildren(backdrop);
    if (!isDeleting) cancel.focus();
  }

  function render(state) {
    renderSummary(state.summary);
    renderNotice(state.hasWithdrawnProducts);
    renderError(state.error, state.status === SELLER_PRODUCTS_STATUS.ERROR);
    renderFilter(state.filters, state.selectedStatus);
    renderConfirmation(state.pendingDelete, state.isDeleting);

    switch (state.status) {
      case SELLER_PRODUCTS_STATUS.LOADING:
        renderLoading();
        break;
      case SELLER_PRODUCTS_STATUS.ERROR:
        content.replaceChildren();
        break;
      case SELLER_PRODUCTS_STATUS.EMPTY:
        renderEmpty();
        break;
      default:
        if (state.visibleTotal === 0) {
          renderFilteredEmpty(state.selectedStatus, state.filters);
        } else {
          renderProducts(
            state.visibleProducts,
            state.visibleTotal,
            state.total,
            state.selectedStatus,
            state.filters,
          );
        }
    }
  }

  render(vm.state.value);
  return vm.state.subscribe(render);
}
