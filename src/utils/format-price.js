const DEFAULT_CURRENCY = 'USD';
const DEFAULT_LOCALE = 'es-BO';

/**
 * Formatea un valor como moneda para cualquier vista o componente.
 *
 * @param {number|string} price Precio recibido del modelo.
 * @param {string} [currency] Código ISO de moneda.
 * @param {string} [locale] Locale usado por Intl.
 * @returns {string} Precio legible o un guion cuando el valor es inválido.
 */
export function formatPrice(
  price,
  currency = DEFAULT_CURRENCY,
  locale = DEFAULT_LOCALE,
) {
  const amount = Number(price);
  if (!Number.isFinite(amount)) return '—';
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount);
  } catch {
    return `$${amount.toFixed(2)}`;
  }
}
