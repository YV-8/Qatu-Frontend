import './rating.css';

/**
 * Normaliza una calificación al rango permitido de 0 a 5.
 *
 * @param {number|string} rating Calificación recibida por el modelo.
 * @returns {string|null} Valor con un decimal o null cuando es inválido.
 */
export function formatRating(rating) {
  const value = Number(rating);
  if (!Number.isFinite(value)) return null;
  return Math.min(5, Math.max(0, value)).toFixed(1);
}

/**
 * Crea la calificación visible en formato "4.8 ★".
 *
 * @param {number|string} rating Calificación del producto.
 * @returns {HTMLElement|null} Elemento reutilizable o null si no hay valor.
 */
export function createRating(rating) {
  const value = formatRating(rating);
  if (value === null) return null;

  const container = document.createElement('span');
  container.className = 'rating';
  container.setAttribute('aria-label', `Calificación: ${value} de 5`);

  const score = document.createElement('span');
  score.className = 'rating__score';
  score.textContent = value;

  const star = document.createElement('span');
  star.className = 'rating__star';
  star.textContent = '★';
  star.setAttribute('aria-hidden', 'true');

  container.append(score, star);
  return container;
}
