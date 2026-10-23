import './not-found-view.css';

/**
 * Pantalla 404 (FE-US-13).
 *
 * Se usa en dos casos: producto inexistente (el detalle navega acá) y
 * rutas desconocidas (fallback del router).
 *
 * @param {HTMLElement} root Contenedor (por ejemplo #app).
 * @param {{title?: string, message?: string}} [copy] Textos propios.
 * @returns {void}
 */
export function renderNotFound(root, { title, message } = {}) {
  const section = document.createElement('section');
  section.className = 'not-found';
  section.setAttribute('role', 'alert');

  const code = document.createElement('p');
  code.className = 'not-found__code';
  code.textContent = '404';

  const heading = document.createElement('h1');
  heading.className = 'not-found__title';
  heading.textContent = title || 'Página no encontrada';

  const detail = document.createElement('p');
  detail.className = 'not-found__message';
  detail.textContent = message || 'La página que buscás no existe o fue movida.';

  const link = document.createElement('a');
  link.className = 'not-found__link';
  link.href = '/';
  link.textContent = 'Volver al catálogo';

  section.append(code, heading, detail, link);
  root.replaceChildren(section);
}
