import './catalog-view.css';
import { createProductCard } from '../../components/product-card/product-card.js';
import { createPagination } from '../../components/pagination/pagination.js';
import { CATALOG_STATUS } from '../../viewmodels/catalog-vm.js';
import { createCatalogToolbar } from './catalog-toolbar.js';

/**
 * Pantalla del catálogo general de productos (FE-US-12).
 *
 * Renderiza el grid responsive de tarjetas y los estados loading, error y
 * empty, y se suscribe al ViewModel para re-renderizar ante cada cambio.
 * No llama al backend directamente: toda la lógica vive en el viewmodel.
 *
 * @param {HTMLElement} root Elemento contenedor (por ejemplo #app).
 * @param {{state: Observable, retry: Function, search: Function,
 *   clearFilters: Function, goToPage: Function}} vm ViewModel.
 * @returns {() => void} Función que desuscribe la vista del viewmodel.
 */
export function renderCatalog(
  root,
  vm,
  {
    onAddToCart,
    onSearchChange,
    onSortChange,
    onCategoryChange,
    onPriceChange,
    onAuthorChange,
    onPageChange,
    onFiltersClear,
  } = {},
) {
  const section = document.createElement('section');
  section.className = 'catalog';
  section.innerHTML = `
    <header class="catalog__header">
      <h1 class="catalog__title">Productos</h1>
      <p class="catalog__summary" data-summary hidden></p>
    </header>
    <div data-toolbar></div>
    <main data-content></main>
  `;
  root.replaceChildren(section);

  const content = section.querySelector('[data-content]');
  const toolbarSlot = section.querySelector('[data-toolbar]');
  const summary = section.querySelector('[data-summary]');
  const toolbar = createCatalogToolbar(vm, {
    onSearchChange,
    onSortChange,
    onCategoryChange,
    onPriceChange,
    onAuthorChange,
    onFiltersClear,
  });
  toolbarSlot.replaceChildren(toolbar.element);

  /**
   * Tarjetas esqueleto mostradas mientras carga la página.
   *
   * @returns {DocumentFragment} Seis tarjetas-placeholder.
   */
  function renderLoading() {
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < 6; i += 1) {
      const skeleton = document.createElement('div');
      skeleton.className = 'catalog__skeleton';
      skeleton.setAttribute('aria-hidden', 'true');
      fragment.append(skeleton);
    }
    const message = document.createElement('p');
    message.className = 'catalog__message';
    message.setAttribute('role', 'status');
    message.textContent = 'Cargando productos…';
    const wrapper = document.createElement('div');
    wrapper.className = 'catalog__grid catalog__grid--loading';
    wrapper.append(fragment);
    return wrap(wrapper, message);
  }

  /**
   * Estado de error con acción de reintento (AC: error state).
   *
   * @param {string} detail Mensaje técnico del error.
   * @returns {HTMLElement} Bloque de error.
   */
  function renderError(detail) {
    const box = document.createElement('div');
    box.className = 'catalog__state catalog__state--error';
    box.setAttribute('role', 'alert');
    const title = document.createElement('p');
    title.className = 'catalog__state-title';
    title.textContent = 'We could not load the products';
    const message = document.createElement('p');
    message.className = 'catalog__state-detail';
    message.textContent = detail;
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'catalog__retry';
    retry.textContent = 'Retry';
    retry.addEventListener('click', () => vm.retry());
    box.append(title, message, retry);
    return box;
  }

  /**
   * Estado vacío (AC: empty state).
   *
   * @returns {HTMLElement} Bloque de lista vacía.
   */
  function renderEmpty(hasFilters) {
    const box = document.createElement('div');
    box.className = 'catalog__state';
    box.setAttribute('role', 'status');
    const title = document.createElement('p');
    title.className = 'catalog__state-title';
    title.textContent = hasFilters
      ? 'No results for your search'
      : 'No products found';
    const message = document.createElement('p');
    message.className = 'catalog__state-detail';
    message.textContent = hasFilters
      ? 'Try other words or remove a filter.'
      : 'Try again later or with other filters.';
    box.append(title, message);
    return box;
  }

  /**
   * Estado vacío de una búsqueda (FE-US-19): sugiere ampliar la búsqueda
   * y ofrece limpiar los filtros. Se distingue del estado de error, que
   * ofrece reintentar.
   *
   * @param {string} query Término buscado.
   * @returns {HTMLElement} Bloque de sin resultados.
   */
  function renderEmptySearch(query) {
    const box = document.createElement('div');
    box.className = 'catalog__state catalog__state--search';
    box.setAttribute('role', 'status');
    const icon = document.createElement('span');
    icon.className = 'catalog__state-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = `
      <svg viewBox="0 0 48 48" focusable="false">
        <circle cx="21" cy="21" r="11" fill="none" stroke="currentColor" stroke-width="3" />
        <path d="m29 29 9 9" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
      </svg>
    `;
    const title = document.createElement('p');
    title.className = 'catalog__state-title';
    title.textContent = query
      ? `No results for “${query}”`
      : 'No products with those filters';
    const message = document.createElement('p');
    message.className = 'catalog__state-detail';
    message.textContent =
      'Try shorter words, fewer terms, or check your spelling.';
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'catalog__clear';
    clear.textContent = 'Clear filters';
    clear.addEventListener('click', () => toolbar.clearAll());
    box.append(icon, title, message, clear);
    return box;
  }

  /**
   * Grid de tarjetas + paginación (AC: grid responsive + pagination).
   *
   * @param {Object[]} products Productos del contrato.
   * @param {{page: number, totalPages: number, total: number}} meta Paginación.
   * @returns {HTMLElement} Contenedor listo.
   */
  
  function renderReady(products, meta) {
    const grid = document.createElement('div');
    grid.className = 'catalog__grid';
    for (const product of products) grid.append(createProductCard(product, { onAddToCart }));
    const pagination = createPagination({
      meta,
      onPageChange: (page) => {
        vm.goToPage(page);
        onPageChange?.(page);
      },
    });
    const wrapper = document.createElement('div');
    wrapper.append(grid, pagination);
    return wrapper;
  }

  /** Envuelve una lista de nodos en un contenedor. */
  function wrap(...nodes) {
    const fragment = document.createDocumentFragment();
    fragment.append(...nodes);
    return fragment;
  }

  /**
   * Pinta el estado actual del viewmodel.
   *
   * @param {{status: string, products: Object[], meta: Object, error: string}} state Estado.
   */
  function render(state) {
    const hasSummary = [
      CATALOG_STATUS.READY,
      CATALOG_STATUS.EMPTY,
      CATALOG_STATUS.EMPTY_SEARCH,
    ].includes(state.status);
    summary.hidden = !hasSummary;
    if (hasSummary) {
      summary.textContent =
        `${state.meta.total} productos · Página ${state.meta.page} de ${state.meta.totalPages}`;
    }

    switch (state.status) {
      case CATALOG_STATUS.LOADING:
        content.replaceChildren(renderLoading());
        break;
      case CATALOG_STATUS.ERROR:
        content.replaceChildren(renderError(state.error));
        break;
      case CATALOG_STATUS.EMPTY:
        content.replaceChildren(renderEmpty(false));
        break;
      case CATALOG_STATUS.EMPTY_SEARCH:
        content.replaceChildren(renderEmptySearch(state.filters.q));
        break;
      default:
        content.replaceChildren(renderReady(state.products, state.meta));
    }
  }

  render(vm.state.value);
  const unsubscribe = vm.state.subscribe(render);
  return () => {
    unsubscribe();
    toolbar.dispose();
  };
}
