import { http } from '../core/http-client.js';

// Frontend integration contract, pending implementation in the backend:
// GET /products/:id/rating -> { rating: 1..5 | null }
// PUT /products/:id/rating { rating } and DELETE /products/:id/rating
// -> { averageRating: number, ratingCount: number }.
const path = (id) => `/products/${encodeURIComponent(id)}/rating`;
export const productRatingService = {
  get: (id) => http.get(path(id)),
  save: (id, rating) => http.put(path(id), { rating }),
  remove: (id) => http.delete(path(id)),
};
