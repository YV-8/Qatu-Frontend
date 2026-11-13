import './badge.css';

/**
 * Etiquetas de estado (badges) del producto (FE-US-13).
 */
export const BADGE_TONES = Object.freeze({
  SUCCESS: 'success',
  DANGER: 'danger',
  MUTED: 'muted',
});

/**
 * Crea un badge de estado.
 *
 * @param {string} label Texto visible (ej. "Agotado").
 * @param {string} [tone] Tono visual (BADGE_TONES).
 * @returns {HTMLElement} Elemento <span class="badge">.
 */
export function createBadge(label, tone = BADGE_TONES.MUTED) {
  const badge = document.createElement('span');
  badge.className = `badge badge--${tone}`;
  badge.textContent = label;
  return badge;
}

/**
 * Deriva el badge de disponibilidad desde el stock del contrato.
 * Sin `stock` en la respuesta → null (no se inventa disponibilidad).
 *
 * @param {Object} product Producto del contrato.
 * @returns {HTMLElement|null} Badge listo o null.
 */
export function createAvailabilityBadge(product) {
  const stock = product?.stock;
  if (typeof stock !== 'number') return null;
  return stock > 0
    ? createBadge('Disponible', BADGE_TONES.SUCCESS)
    : createBadge('Agotado', BADGE_TONES.DANGER);
}
