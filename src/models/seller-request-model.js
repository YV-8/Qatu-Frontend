import { http } from '../core/http-client.js';
import { session } from '../viewmodels/session-store.js';

export const SELLER_REQUEST_STATUS = Object.freeze({
    SENT: 'SENT',
    APPROVED: 'APPROVED',
    DENIED: 'DENIED',
});

let cachedUserKey = '';
let cachedLatestRequest = null;

function activeUserKey() {
    const user = session.user.value;
    if (!user) return '';
    return String(user.id ?? user.externalId ?? user.email ?? '');
}

session.user.subscribe(() => {
    const nextKey = activeUserKey();
    if (nextKey !== cachedUserKey) {
        cachedUserKey = nextKey;
        cachedLatestRequest = null;
    }
});

/**
 * Normaliza el estado devuelto por la API para que las vistas muestren
 * "Sent" en solicitudes pendientes/enviadas.
 */
export function normalizeSellerRequestStatus(status) {
    if (typeof status === 'number') {
        if (status === 2) return SELLER_REQUEST_STATUS.APPROVED;
        if (status === 3 || status === 4) return SELLER_REQUEST_STATUS.DENIED;
        return SELLER_REQUEST_STATUS.SENT;
    }
    const raw = String(status ?? '').trim().toUpperCase();
    if (raw === 'APPROVED') return SELLER_REQUEST_STATUS.APPROVED;
    if (raw === 'DENIED' || raw === 'REJECTED') return SELLER_REQUEST_STATUS.DENIED;
    return SELLER_REQUEST_STATUS.SENT;
}

function normalizeSellerRequest(raw, fallback = {}) {
    if (!raw || typeof raw !== 'object') {
        return {
            id: null,
            title: fallback.title ?? '',
            urls: Array.isArray(fallback.urls) ? [...fallback.urls] : [],
            description: fallback.description ?? '',
            status: SELLER_REQUEST_STATUS.SENT,
            createdAt: new Date().toISOString(),
            reviewNote: null,
        };
    }
    const rawUrls = raw.urls ?? raw.Urls ?? (raw.url ?? raw.Url ? [raw.url ?? raw.Url] : null);
    return {
        id: raw.sellerRequestId ?? raw.SellerRequestId ?? raw.id ?? null,
        title: raw.title ?? raw.Title ?? fallback.title ?? '',
        urls: Array.isArray(rawUrls) ? rawUrls : (Array.isArray(fallback.urls) ? [...fallback.urls] : []),
        description: raw.description ?? raw.Description ?? raw.message ?? fallback.description ?? '',
        status: normalizeSellerRequestStatus(raw.status ?? raw.Status),
        createdAt: raw.createdAt ?? raw.CreatedAt ?? raw.dateRequest ?? new Date().toISOString(),
        reviewNote: raw.reviewNote ?? raw.ReviewNote ?? null,
    };
}

/**
 * Convierte errores HTTP de /seller-requests en mensajes claros para la UI,
 * destacando conflictos 409 específicos.
 */
export function toSellerRequestError(error) {
    const status = error?.status ?? 0;
    const body = error?.data ?? null;
    const code = body?.error?.code ?? body?.code ?? error?.code ?? null;
    const backendMessage = String(body?.error?.message ?? body?.message ?? body?.Message ?? '').trim();
    const rawFallback = String(error?.message ?? '').trim();
    const detail = backendMessage || (rawFallback && rawFallback !== `HTTP ${status}` ? rawFallback : '');
    const hint = `${code ?? ''} ${detail}`.toLowerCase();

    let message = detail;
    if (status === 409) {
        if (hint.includes('pending') || hint.includes('already_exists') || hint.includes('duplicate')) {
            message = 'You already have a pending seller request. Please wait for an administrator to review it in queue order.';
        } else if (hint.includes('already_seller') || hint.includes('already a seller') || hint.includes('role')) {
            message = 'Your account already has seller permissions and does not need another application.';
        } else if (!message) {
            message = 'Conflict (409): a seller application already exists or cannot be submitted for this account.';
        }
    } else if (!message) {
        message = status === 401
            ? 'Your session has expired. Please sign in again.'
            : status === 403
                ? 'Only buyer accounts can submit a seller application.'
                : 'Unable to submit your seller application right now. Please try again.';
    }

    const normalized = new Error(message);
    normalized.status = status;
    normalized.code = code;
    normalized.isConflict = status === 409;
    return normalized;
}

export function resetSellerRequestCache() {
    cachedUserKey = activeUserKey();
    cachedLatestRequest = null;
}

export const sellerRequestModel = {
    async submit({ title, urls = [], description }) {
        const cleanUrls = (Array.isArray(urls) ? urls : [])
            .map((item) => String(item ?? '').trim())
            .filter(Boolean);
        const payload = {
            title: String(title ?? '').trim(),
            urls: cleanUrls,
            description: String(description ?? '').trim(),
        };
        try {
            const response = await http.post('/seller-requests', payload);
            const record = normalizeSellerRequest(response, payload);
            cachedUserKey = activeUserKey();
            cachedLatestRequest = record;
            return record;
        } catch (error) {
            throw toSellerRequestError(error);
        }
    },

    async getMyLatest() {
        const key = activeUserKey();
        if (key && key === cachedUserKey && cachedLatestRequest) {
            return cachedLatestRequest;
        }
        try {
            const data = await http.get('/seller-requests/me');
            const list = Array.isArray(data)
                ? data
                : (Array.isArray(data?.data) ? data.data : (data ? [data] : []));
            if (!list.length) return null;
            const latest = [...list].sort((a, b) => {
                const ta = Date.parse(a?.createdAt ?? a?.CreatedAt ?? a?.dateRequest ?? 0) || 0;
                const tb = Date.parse(b?.createdAt ?? b?.CreatedAt ?? b?.dateRequest ?? 0) || 0;
                return tb - ta;
            })[0];
            const normalized = normalizeSellerRequest(latest);
            cachedUserKey = key;
            cachedLatestRequest = normalized;
            return normalized;
        } catch (error) {
            // Si aún no tiene solicitudes o el endpoint no responde 200, no bloqueamos el perfil.
            if (error?.status === 404 || error?.status === 405 || error?.status === 403) {
                return cachedLatestRequest;
            }
            return cachedLatestRequest;
        }
    },
};

