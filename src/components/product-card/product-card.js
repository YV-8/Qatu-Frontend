import './product-card.css';
import { createAvailabilityBadge } from '../badge/badge.js';
import { createRating } from '../rating/rating.js';
import { formatPrice } from '../../utils/format-price.js';

// Mantiene la API pública histórica del componente sin duplicar la utilidad.
export { formatPrice } from '../../utils/format-price.js';

/** Convierte una categoría string u objeto en un nombre visible. */
function categoryNameOf(category) {
  if (typeof category === 'string') return category.trim();
  if (category && typeof category === 'object') {
    return String(category.name ?? category.title ?? '').trim();
  }
  return '';
}

/** Acepta una categoría individual o un arreglo sin duplicados. */
function categoryNamesOf(category) {
  const categories = Array.isArray(category) ? category : [category];
  return [...new Set(categories.map(categoryNameOf).filter(Boolean))];
}

/**
 * Crea una tarjeta enlazada al detalle del producto.
 *
 * @param {Object} product Producto entregado por ProductModel.
 * @returns {HTMLElement} Elemento article listo para el catálogo.
 */
export function createProductCard(product) {
  const card = document.createElement('article');
  card.className = 'product-card';

  const link = document.createElement('a');
  link.className = 'product-card__link';
  link.href = `/products/${encodeURIComponent(product.id)}`;

  const availability = createAvailabilityBadge(product);
  if (product.photo) {
    const media = document.createElement('div');
    media.className = 'product-card__media';

    const image = document.createElement('img');
    image.className = 'product-card__image';
    image.src = product.photo;
    image.alt = product.name ? `Fotografía de ${product.name}` : 'Fotografía del producto';
    image.loading = 'lazy';
    image.decoding = 'async';
    image.addEventListener('error', () => {
      media.classList.add('product-card__media--error');
      image.remove();
    }, { once: true });
    media.append(image);

    if (availability) {
      availability.classList.add('badge--overlay');
      media.append(availability);
    }
    link.append(media);
  } else if (availability) {
    link.append(availability);
  }

  const categories = categoryNamesOf(product.category);
  if (categories.length) {
    const categoryList = document.createElement('div');
    categoryList.className = 'product-card__categories';
    categoryList.setAttribute('aria-label', 'Categorías');
    categories.forEach((category) => {
      const chip = document.createElement('span');
      chip.className = 'product-card__category';
      chip.textContent = category;
      categoryList.append(chip);
    });
    link.append(categoryList);
  }

  const name = document.createElement('h3');
  name.className = 'product-card__name';
  name.textContent = product.name || 'Sin nombre';
  link.append(name);

  if (product.description) {
    const description = document.createElement('p');
    description.className = 'product-card__description';
    description.textContent = product.description;
    link.append(description);
  }

  const rating = createRating(product.rating);
  if (rating) link.append(rating);

  const price = document.createElement('p');
  price.className = 'product-card__price';
  price.textContent = formatPrice(product.price);
  link.append(price);

  card.append(link);
  return card;
}
