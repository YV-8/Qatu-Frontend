import { validateSearch, SEARCH_STATUS } from './search-query.js';

const PARAM = 'q';

/** Lee ?q= de la URL. Devuelve '' si falta o no es válido. */
export function readSearchFromUrl() {
    const raw = new URLSearchParams(window.location.search).get(PARAM) ?? '';
    const result = validateSearch(raw);
    return result.status === SEARCH_STATUS.VALID ? result.query : '';
}

/** Escribe (o quita) ?q= sin recargar y sin agregar entradas al historial. */
export function writeSearchToUrl(query) {
    const url = new URL(window.location.href);
    if (query) url.searchParams.set('q', query);
    else url.searchParams.delete('q');
    window.history.replaceState(window.history.state, '', url);
}