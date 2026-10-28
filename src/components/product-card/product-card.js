import './product-card.css';
import { createAvailabilityBadge } from '../badge/badge.js';
import { createRating } from '../rating/rating.js';
import { formatPrice } from '../../utils/format-price.js';
import '../add-to-cart-button/add-to-cart-button.js';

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
 * Crea una tarjeta enlazada al detalle del producto, con botón de carrito.
 *
 * @param {Object} product Producto entregado por ProductModel.
 * @param {{onAddToCart?: (product: Object) => boolean | void}} [options]
 *   onAddToCart: se llama al pulsar "Add to cart". Si devuelve false, el
 *   producto no se agregó y el botón no muestra "Added".
 * @returns {HTMLElement} Elemento article listo para el catálogo.
 */
export function createProductCard(product, { onAddToCart } = {}) {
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

  const footer = document.createElement('div');
  footer.className = 'product-card__footer';
  const info = document.createElement('div');
  info.className = 'product-card__info';
  info.append();

  // Derecha: el botón
  const addButton = document.createElement('qatu-add-to-cart');
  const soldOut = product.stock != null && Number(product.stock) === 0;
  addButton.disabled = soldOut;
  if (soldOut) addButton.title = 'Out of stock';

  addButton.addEventListener('add-to-cart', () => {
    if (onAddToCart?.(product) !== false) addButton.showAdded();
  });

  footer.append(info, addButton);
  card.append(footer);
  return card;
}
