import './catalog-toolbar.css';
import '../../components/search-box/search-box.js';
import '../../components/filter-select/fiter-select.js';

export function createCatalogToolbar(vm) {
    const element = document.createElement('div');
    element.className = 'catalog-toolbar';

    const search = document.createElement('qatu-search-box');

    const category = document.createElement('qatu-filter-select');
    category.setAttribute('label', 'Category');

    const author = document.createElement('qatu-filter-select');
    author.setAttribute('label', 'Author');

    element.append(search, category, author);

    // Acciones del usuario -> ViewModel
    search.addEventListener('search-change', (event) => vm.setSearch(event.detail.value));
    category.addEventListener('filter-change', (event) => vm.setCategory(event.detail.value));
    author.addEventListener('filter-change', (event) => vm.setAuthor(event.detail.value));

    // ViewModel -> listas de las pastillas (solo si cambiaron)
    let lastOptions = null;
    const syncOptions = ({ options }) => {
        if (options === lastOptions) return;
        lastOptions = options;
        category.options = options.categories;
        author.options = options.authors;
    };
    syncOptions(vm.state.value);
    const unsubscribe = vm.state.subscribe(syncOptions);

    return { element, dispose: unsubscribe };
}