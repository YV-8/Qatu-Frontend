import { http } from '../core/http-client.js';

const path = (id) => `/products/${encodeURIComponent(id)}/comments`;

// Adapt the API DTO at the boundary; components do not depend on transport names.
function mapComment(comment) {
  return {
    id: comment.id,
    authorId: comment.author?.id,
    authorName: comment.author?.name || 'User',
    content: comment.body,
    rating: comment.rating,
    createdAt: comment.createdAt,
  };
}

export const productCommentsService = {
  list: async (id) => (await http.get(path(id))).map(mapComment),
  create: async (id, { body, rating }) => mapComment(await http.post(path(id), { body, rating })),
};
