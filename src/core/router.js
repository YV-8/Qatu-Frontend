/**
 * Enrutador mínimo basado en History API (COMPARTIDO — capa core).
 *
 * Creado para FE-US-13 (detalle y pantalla 404) como primera
 * implementación del placeholder `router.js`. Cualquier cambio sobre este
 * archivo debe avisarse en la MR: lo consumen todas las vistas.
 *
 * Soporta: rutas con parámetros (`/products/:id`), fallback `*`,
 * navegación con pushState/replaceState, botón atrás/adelante del
 * navegador y clics en enlaces internos.
 */

/**
 * Decodifica un segmento de ruta; si el percent-encoding está malformado
 * (ej. "%zz") devuelve el valor crudo en vez de lanzar URIError.
 *
 * @param {string} value Segmento crudo de la URL.
 * @returns {string} Valor decodificado o crudo.
 */
function safeDecode(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * Coincide un pathname contra un patrón de ruta.
 *
 * @param {string} pattern Patrón con `:param` o `*`.
 * @param {string} pathname Ruta a evaluar.
 * @returns {Object|null} `{ params }` si coincide, o null.
 */
function matchPattern(pattern, pathname) {
  if (pattern === '*') return { params: {} };
  const patternParts = pattern.split('/').filter(Boolean);
  const pathParts = pathname.split('/').filter(Boolean);
  if (patternParts.length !== pathParts.length) return null;
  const params = {};
  for (let i = 0; i < patternParts.length; i += 1) {
    const expected = patternParts[i];
    const actual = pathParts[i];
    if (expected.startsWith(':')) {
      params[expected.slice(1)] = safeDecode(actual);
    } else if (expected !== actual) {
      return null;
    }
  }
  return { params };
}

/**
 * Crea una instancia del enrutador.
 *
 * @param {Object} config Configuración.
 * @param {Array<{pattern: string, handler: (params: Object) => void}>} config.routes
 *   Rutas en orden de prioridad; `'*'` es el fallback.
 * @param {(pathname: string) => void} [config.onNavigate] Callback tras cada render.
 * @returns {{start: Function, navigate: Function, destroy: Function}}
 */
export function createRouter({ routes, onNavigate }) {
  let started = false;

  /** Renderiza la ruta actual. */
  function render() {
    const pathname = location.pathname;
    const route =
      routes.find((r) => r.pattern !== '*' && matchPattern(r.pattern, pathname)) ??
      routes.find((r) => r.pattern === '*');
    const match = route ? matchPattern(route.pattern, pathname) : { params: {} };
    route?.handler(match.params);
    onNavigate?.(pathname);
  }

  /**
   * Navega a una ruta.
   *
   * @param {string} path Ruta destino (ej. "/products/prd_01").
   * @param {{replace?: boolean}} [options] `replace` reemplaza el historial.
   */
  function navigate(path, { replace = false } = {}) {
    if (replace) history.replaceState({}, '', path);
    else history.pushState({}, '', path);
    render();
  }

  /** Intercepta clics en enlaces internos del mismo documento. */
  function onClick(event) {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = event.target.closest?.('a[href]');
    if (!anchor || anchor.target || anchor.download) return;
    const url = new URL(anchor.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.search) return;
    event.preventDefault();
    navigate(url.pathname + url.search);
  }

  /** Estado inicial: empieza a escuchar y renderiza la ruta actual. */
  function start() {
    if (started) return render();
    started = true;
    addEventListener('popstate', render);
    addEventListener('click', onClick);
    return render();
  }

  /** Detiene el enrutador (uso raro; preparado para tests/hot-reload). */
  function destroy() {
    removeEventListener('popstate', render);
    removeEventListener('click', onClick);
    started = false;
  }

  return { start, navigate, destroy };
}
