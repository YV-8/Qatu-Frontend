import { http } from '../core/http-client.js';

// Frontend contract pending backend implementation:
// GET /products/:id/comments -> [{ id, authorName, content, createdAt }]
// POST /products/:id/comments { content } -> { id, authorName, content, createdAt }
const path = (id) => `/products/${encodeURIComponent(id)}/comments`;
export const productCommentsService = {
  list: (id) => http.get(path(id)),
  create: (id, content) => http.post(path(id), { content }),
};
