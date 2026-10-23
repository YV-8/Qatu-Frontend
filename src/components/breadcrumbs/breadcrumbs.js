import './breadcrumbs.css';

/**
 * Crea una miga de pan (breadcrumbs) navegable (FE-US-13).
 *
 * @param {Array<{label: string, href?: string, current?: boolean}>} items
 *   Ruta de migas; el último ítem se marca como actual (aria-current).
 * @returns {HTMLElement} Elemento <nav aria-label="Miga de pan">
 *   con <ol> y enlaces internos (el router los intercepta).
 */
export function createBreadcrumbs(items) {
  const nav = document.createElement('nav');
  nav.className = 'breadcrumbs';
  nav.setAttribute('aria-label', 'Miga de pan');

  const list = document.createElement('ol');
  list.className = 'breadcrumbs__list';

  items.forEach((item, index) => {
    const li = document.createElement('li');
    li.className = 'breadcrumbs__item';

    if (index > 0) {
      const separator = document.createElement('span');
      separator.className = 'breadcrumbs__separator';
      separator.textContent = '/';
      separator.setAttribute('aria-hidden', 'true');
      li.append(separator);
    }

    if (item.current || !item.href) {
      const current = document.createElement('span');
      current.className = 'breadcrumbs__current';
      current.textContent = item.label;
      if (item.current) current.setAttribute('aria-current', 'page');
      li.append(current);
    } else {
      const link = document.createElement('a');
      link.className = 'breadcrumbs__link';
      link.href = item.href;
      link.textContent = item.label;
      li.append(link);
    }

    list.append(li);
  });

  nav.append(list);
  return nav;
}
