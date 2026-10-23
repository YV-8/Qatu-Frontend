import './product-card.css';

/**
 * Moneda por defecto mientras el contrato no expone currency
 * (pendiente de confirmar con el equipo/backend).
 */
const DEFAULT_CURRENCY = 'USD';
const LOCALE = 'es-AR';

/**
 * Formatea un precio como moneda legible ($ 199,99).
 *
 * @param {number|string} price Precio del producto.
 * @param {string} [currency] Código ISO de moneda (por defecto USD).
 * @returns {string} Precio formateado o "—" si el valor no es numérico.
 */
export function formatPrice(price, currency = DEFAULT_CURRENCY) {
  const amount = Number(price);
  if (!Number.isFinite(amount)) return '—';
  try {
    return new Intl.NumberFormat(LOCALE, { style: 'currency', currency }).format(amount);
  } catch {
    return `$${amount.toFixed(2)}`;
  }
}

/**
 * Normaliza la categoría del contrato: puede venir como string u objeto.
 *
 * @param {string|Object|undefined} category Categoría del producto.
 * @returns {string} Nombre visible de la categoría (posiblemente vacío).
 */
function normalizeCategory(category) {
  if (typeof category === 'string') return category.trim();
  if (category && typeof category === 'object') {
    return String(category.name ?? category.title ?? '').trim();
  }
  return '';
}

/**
 * Deriva el estado de disponibilidad desde el stock del contrato.
 *
 * @param {Object} product Producto del contrato.
 * @returns {{label: string, tone: 'ok'|'out'}|null} Badge a mostrar, o null
 *   si el backend no informa stock (no se inventa disponibilidad).
 */
function availabilityOf(product) {
  const stock = product?.stock;
  if (typeof stock !== 'number') return null;
  return stock > 0
    ? { label: 'Disponible', tone: 'ok' }
    : { label: 'Agotado', tone: 'out' };
}

/**
 * Crea una tarjeta de producto del catálogo (FE-US-12).
 *
 * Muestra nombre, precio con moneda, categoría y estado de disponibilidad.
 * Todo el texto de usuario se asigna con textContent (sin HTML del dato).
 *
 * @param {Object} product Producto del contrato
 *   { id, name, description, price, seller, category, stock? }.
 * @returns {HTMLElement} Elemento <article class="product-card">.
 */
export function createProductCard(product) {
  const card = document.createElement('article');
  card.className = 'product-card';

  const link = document.createElement('a');
  link.className = 'product-card__link';
  link.href = `/products/${encodeURIComponent(product.id)}`;

  const category = normalizeCategory(product.category);
  if (category) {
    const chip = document.createElement('span');
    chip.className = 'product-card__category';
    chip.textContent = category;
    link.append(chip);
  }

  const availability = availabilityOf(product);
  if (availability) {
    const badge = document.createElement('span');
    badge.className = `product-card__badge product-card__badge--${availability.tone}`;
    badge.textContent = availability.label;
    link.append(badge);
  }

  const name = document.createElement('h3');
  name.className = 'product-card__name';
  name.textContent = product.name || 'Sin nombre';
  link.append(name);

  const price = document.createElement('p');
  price.className = 'product-card__price';
  price.textContent = formatPrice(product.price);
  link.append(price);

  card.append(link);
  return card;
}
