import './catalog-toolbar.css';
import '../../components/search-box/search-box.js';
import '../../components/filter-select/fiter-select.js';
import '../../components/sort-select/sort-select.js';
import '../../components/category-filter/category-filter.js';
import '../../components/price-filter/price-filter.js';
import { SORT_OPTIONS } from '../../models/product-sort-options.js';

export function createCatalogToolbar(
    vm,
    {
        onSearchChange,
        onSortChange,
        onCategoryChange,
        onPriceChange,
        onAuthorChange,
        onFiltersClear,
    } = {},
) {
    const element = document.createElement('div');
    element.className = 'catalog-toolbar';

    const search = document.createElement('qatu-search-box');

    const sort = document.createElement('qatu-sort-select');
    sort.setAttribute('label', 'Sort by');

    const category = document.createElement('qatu-category-filter');

    const price = document.createElement('qatu-price-filter');

    const author = document.createElement('qatu-filter-select');
    author.setAttribute('label', 'Author');

    const clearFilters = document.createElement('button');
    clearFilters.type = 'button';
    clearFilters.className = 'catalog-toolbar__clear';
    clearFilters.textContent = 'Clear filters';

    element.append(search, sort, category, price, author, clearFilters);

    const clearControls = () => {
        search.value = '';
        category.value = '';
        category.clearSearch();
        price.clear();
        author.value = '';
    };

    const clearAll = () => {
        clearControls();
        vm.clearFilters();
        onFiltersClear?.();
    };

    // Acciones del usuario -> ViewModel
    search.addEventListener('search-change', (event) => {
        vm.setSearch(event.detail.value);
        onSearchChange?.(event.detail.value);
    });
    category.addEventListener('category-change', (event) => {
        vm.setCategory(event.detail.value);
        onCategoryChange?.(event.detail.value);
    });
    price.addEventListener('price-change', (event) => {
        vm.setPriceRange(event.detail);
        onPriceChange?.(event.detail);
    });
    author.addEventListener('filter-change', (event) => {
        vm.setAuthor(event.detail.value);
        onAuthorChange?.(event.detail.value);
    });
    sort.addEventListener('sort-change', (event) => {
        vm.setSort(event.detail.value);
        onSortChange?.(event.detail.value);
    });
    clearFilters.addEventListener('click', clearAll);

    // ViewModel -> listas de las pastillas (solo si cambiaron)
    let lastOptions = null;
    const syncState = ({ options, filters, sort: currentSort }) => {
        if (options !== lastOptions) {
            lastOptions = options;
            category.options = options.categories;
            author.options = options.authors;
        }
        search.value = filters.q;
        category.value = filters.category;
        price.value = { minPrice: filters.minPrice, maxPrice: filters.maxPrice };
        author.value = filters.author;
        sort.value = currentSort;
        clearFilters.disabled =
            !Object.values(filters).some(Boolean) && currentSort === SORT_OPTIONS.NEWEST;
    };
    syncState(vm.state.value);
    const unsubscribe = vm.state.subscribe(syncState);

    return {
        element,
        clear: clearControls,
        clearAll,
        dispose: unsubscribe,
    };
}
