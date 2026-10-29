import './pagination.css';

/**
 * Crea el control de paginación del catálogo (FE-US-12).
 *
 * Muestra "Anterior" / ventana de páginas / "Siguiente" con estado actual
 * (aria-current), deshabilitados en los extremos y saltos con "…" cuando
 * hay muchas páginas.
 *
 * @param {Object} options Opciones.
 * @param {{page: number, totalPages: number}} options.meta Metadatos de paginación.
 * @param {(page: number) => void} options.onPageChange Callback al elegir página.
 * @returns {HTMLElement} Elemento <nav aria-label="Paginación">.
 */
export function createPagination({ meta, onPageChange }) {
  const nav = document.createElement('nav');
  nav.className = 'pagination';
  nav.setAttribute('aria-label', 'Paginación');

  const page = meta?.page ?? 1;
  const totalPages = Math.max(1, meta?.totalPages ?? 1);
  const navigationPage = Math.min(totalPages, Math.max(1, page));

  if (totalPages <= 1) {
    nav.hidden = true;
    return nav;
  }

  /**
   * Calcula las páginas a mostrar: todas si son pocas, o una ventana de 5
   * alrededor de la actual con puntos suspensivos en los extremos.
   */
  function pageNumbers() {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const window = [navigationPage];
    for (let offset = 1; window.length < 5; offset += 1) {
      const before = navigationPage - offset;
      const after = navigationPage + offset;
      if (before > 1) window.unshift(before);
      if (after < totalPages) window.push(after);
      if (before <= 1 && after >= totalPages) break;
    }
    const numbers = [];
    let previous = 0;
    for (const number of window) {
      if (number - previous > 1) numbers.push('…');
      numbers.push(number);
      previous = number;
    }
    if (window[0] > 2) numbers.unshift(1, '…');
    if (window[window.length - 1] < totalPages - 1) numbers.push('…', totalPages);
    return numbers;
  }

  /**
   * Crea un botón de página o elipsis.
   *
   * @param {number|string} content Número de página o '…'.
   * @returns {HTMLElement} Botón o <span> no interactivo.
   */
  function createPageItem(content) {
    if (content === '…') {
      const gap = document.createElement('span');
      gap.className = 'pagination__gap';
      gap.textContent = '…';
      gap.setAttribute('aria-hidden', 'true');
      return gap;
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pagination__page';
    button.textContent = String(content);
    button.setAttribute('aria-label', `Ir a la página ${content}`);
    if (content === page) {
      button.classList.add('is-current');
      button.setAttribute('aria-current', 'page');
    } else {
      button.addEventListener('click', () => onPageChange(Number(content)));
    }
    return button;
  }

  /**
   * Crea el botón Anterior o Siguiente.
   *
   * @param {string} label Texto visible.
   * @param {number} target Página destino.
   * @param {boolean} disabled Si debe quedar deshabilitado.
   * @returns {HTMLElement} Botón de navegación.
   */
  function createStepButton(label, target, disabled) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pagination__step';
    button.textContent = label;
    button.disabled = disabled;
    if (!disabled) button.addEventListener('click', () => onPageChange(target));
    return button;
  }

  nav.append(createStepButton('« Anterior', navigationPage - 1, navigationPage <= 1));
  for (const item of pageNumbers()) nav.append(createPageItem(item));
  nav.append(createStepButton('Siguiente »', navigationPage + 1, navigationPage >= totalPages));

  return nav;
}
