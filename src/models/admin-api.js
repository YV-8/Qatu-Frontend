/**
 * Shared error normalization for the admin endpoints of FE-US-20.
 * Error envelopes differ: auth pipeline (401/403 on protected endpoints) uses
 * `{ error: { code, message, requestId } }` while controller errors are flat
 * `{ code, message }` — read `body.error?.code ?? body.code`.
 *
 * @param {Error} error Error thrown by the http-client interceptor.
 * @returns {Error} Error with a human message plus `code` and `status`.
 */
export function toAdminApiError(error) {
    const body = error?.data ?? null;
    const status = error?.status ?? 0;
    const code = body?.error?.code ?? body?.code ?? error?.code ?? null;
    const detail = body?.error?.message
        ?? body?.message
        ?? (status === 401
            ? 'Your session has expired. Please log in again.'
            : status === 403
                ? 'You do not have permission to perform this action.'
                : status === 0
                    ? 'Unable to reach the server. Please try again.'
                    : `Request failed (${status}).`);
    const message = code ? `${detail} (${code})` : detail;
    const normalized = new Error(message);
    normalized.code = code;
    normalized.status = status;
    return normalized;
}

/**
 * Normalizes the `{ page, limit, total }` meta of the list endpoints.
 *
 * @param {Object} meta Raw meta from the response.
 * @param {number} page Requested page (fallback).
 * @param {number} limit Requested limit (fallback).
 * @returns {{page: number, limit: number, total: number, totalPages: number}}
 */
export function toListMeta(meta, page, limit) {
    const responsePage = Number(meta?.page);
    const responseLimit = Number(meta?.limit);
    const total = Number(meta?.total);
    const safePage = Number.isInteger(responsePage) && responsePage > 0 ? responsePage : page;
    const safeLimit = Number.isInteger(responseLimit) && responseLimit > 0 ? responseLimit : limit;
    const safeTotal = Number.isFinite(total) && total >= 0 ? total : 0;
    return {
        page: safePage,
        limit: safeLimit,
        total: safeTotal,
        totalPages: Math.max(1, Math.ceil(safeTotal / safeLimit)),
    };
}
