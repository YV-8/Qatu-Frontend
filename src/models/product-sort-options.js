export const SORT_OPTIONS = Object.freeze({
  NEWEST: 'newest',
  PRICE_ASC: 'price_asc',
  PRICE_DESC: 'price_desc',
  RATING: 'rating',
  NAME_ASC: 'name_asc',
});

export const CATALOG_SORT_OPTIONS = Object.freeze([
  { value: SORT_OPTIONS.NEWEST, label: 'Newest' },
  { value: SORT_OPTIONS.PRICE_ASC, label: 'Cheapest' },
  { value: SORT_OPTIONS.PRICE_DESC, label: 'Most Expensive' },
  { value: SORT_OPTIONS.RATING, label: 'Rating' },
]);
