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
export function renderCatalog(root, vm) {
  const section = document.createElement('section');
  section.className = 'catalog';
  section.innerHTML = `
    <header class="catalog__header">
      <h1 class="catalog__title">Productos</h1>
      <form class="catalog__search" role="search" data-search>
        <label class="catalog__search-label" for="catalog-search">Buscar productos</label>
        <input
          class="catalog__search-input"
          id="catalog-search"
          type="search"
          name="q"
          placeholder="Buscar productos…"
          autocomplete="off"
        />
        <button class="catalog__search-button" type="submit">Buscar</button>
      </form>
      <p class="catalog__summary" data-summary hidden></p>
    </header>
    <div data-content></div>
  `;
  root.replaceChildren(section);

  const content = section.querySelector('[data-content]');
  const summary = section.querySelector('[data-summary]');
  const toolbar = createCatalogToolbar(vm);
  content.before(toolbar.element);

  const searchForm = section.querySelector('[data-search]');
  const searchInput = searchForm.querySelector('input[name="q"]');

  searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    vm.search(searchInput.value);
  });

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
    title.textContent = 'No pudimos cargar los productos';
    const message = document.createElement('p');
    message.className = 'catalog__state-detail';
    message.textContent = detail;
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'catalog__retry';
    retry.textContent = 'Reintentar';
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
      ? 'Sin resultados para tu búsqueda'
      : 'No se encontraron productos';
    const message = document.createElement('p');
    message.className = 'catalog__state-detail';
    message.textContent = hasFilters
      ? 'Probá con otras palabras o quitá algún filtro.'
      : 'Probá volver más tarde o con otros filtros.';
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
    title.textContent = `No encontramos resultados para “${query}”`;
    const message = document.createElement('p');
    message.className = 'catalog__state-detail';
    message.textContent =
      'Probá con palabras más cortas, menos términos o revisá la ortografía.';
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'catalog__clear';
    clear.textContent = 'Limpiar filtros';
    clear.addEventListener('click', () => {
      searchInput.value = '';
      vm.clearFilters();
    });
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
    for (const product of products) grid.append(createProductCard(product));
    const pagination = createPagination({
      meta,
      onPageChange: (page) => vm.goToPage(page),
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
  const hasActiveFilters = (filters) => Object.values(filters ?? {}).some(Boolean);
  function render(state) {
    // Sincroniza el input con el filtro activo sin pisar lo tipeado.
    if (document.activeElement !== searchInput && searchInput.value !== state.filters.q) {
      searchInput.value = state.filters.q;
    }

    const hasSummary = state.status === CATALOG_STATUS.READY;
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
        content.replaceChildren(renderEmpty(hasActiveFilters(state.filters)));
        break;
      case CATALOG_STATUS.EMPTY_SEARCH:
        content.replaceChildren(renderEmptySearch(state.filters.q));
        break;
      default:
        content.replaceChildren(renderReady(state.products, state.meta));
    }
  }

  render(vm.state.value);
  return vm.state.subscribe(render);
}
