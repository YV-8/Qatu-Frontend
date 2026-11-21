import { Observable } from '../core/observable.js';
import {
    adminSellerRequestsModel,
    SELLER_REQUEST_STATUS,
} from '../models/admin-seller-requests-model.js';
import { REQUEST_STATUS_PRESENTATION } from './admin-seller-requests-vm.js';

export const DETAIL_STATUS = Object.freeze({
    LOADING: 'loading',
    READY: 'ready',
    NOT_FOUND: 'notfound',
    ERROR: 'error',
});

const MIN_REASON_LENGTH = 10;
const MAX_REASON_LENGTH = 500;

function formatDate(value) {
    const text = String(value ?? '').trim();
    if (!text) return 'Not available';
    const parsed = new Date(text);
    if (!Number.isNaN(parsed.getTime())) {
        return new Intl.DateTimeFormat('en-US', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        }).format(parsed);
    }
    return text;
}

function toDetailItem(raw) {
    if (!raw) return null;
    const status = String(raw.status ?? SELLER_REQUEST_STATUS.PENDING).toUpperCase();
    const presentation = REQUEST_STATUS_PRESENTATION[status] ?? {
        label: status || 'UNKNOWN',
        tone: 'muted',
    };
    const networks = Array.isArray(raw.socialNetworks) ? raw.socialNetworks : [];
    return {
        id: raw.id,
        userId: raw.userId,
        userName: String(raw.userName ?? '').trim() || 'Unknown user',
        title: String(raw.title ?? '').trim(),
        phoneNumber: String(raw.phoneNumber ?? '').trim(),
        description: String(raw.description ?? '').trim(),
        socialNetworks: networks
            .map((item) => ({
                name: String(item?.name ?? '').trim(),
                url: String(item?.url ?? '').trim(),
            }))
            .filter((item) => item.name && item.url),
        dateLabel: formatDate(raw.dateRequest),
        status: status === 'REJECTED' ? SELLER_REQUEST_STATUS.DENIED : status,
        statusLabel: presentation.label,
        statusTone: presentation.tone,
        reviewNote: raw.reviewNote ?? null,
    };
}

export function createAdminSellerRequestDetailVm({ model = adminSellerRequestsModel } = {}) {
    let activeId = null;

    const state = new Observable({
        status: DETAIL_STATUS.LOADING,
        request: null,
        error: null,
        submitting: false,
        rejectMode: false,
        reason: '',
        actionError: null,
        actionMessage: null,
    });

    async function load(id) {
        activeId = id;
        state.set({
            status: DETAIL_STATUS.LOADING,
            request: null,
            error: null,
            submitting: false,
            rejectMode: false,
            reason: '',
            actionError: null,
            actionMessage: null,
        });
        try {
            const raw = await model.getById(id);
            if (!raw) {
                state.set({
                    ...state.value,
                    status: DETAIL_STATUS.NOT_FOUND,
                    request: null,
                });
                return;
            }
            state.set({
                ...state.value,
                status: DETAIL_STATUS.READY,
                request: toDetailItem(raw),
            });
        } catch (error) {
            state.set({
                ...state.value,
                status: DETAIL_STATUS.ERROR,
                error: error?.message || 'Unable to load seller request.',
            });
        }
    }

    function openReject() {
        state.set({
            ...state.value,
            rejectMode: true,
            actionError: null,
            actionMessage: null,
        });
    }

    function cancelReject() {
        state.set({
            ...state.value,
            rejectMode: false,
            reason: '',
            actionError: null,
        });
    }

    function setReason(value) {
        state.set({
            ...state.value,
            reason: String(value ?? ''),
            actionError: null,
        });
    }

    async function approve() {
        if (state.value.submitting || !state.value.request) return;
        state.set({
            ...state.value,
            submitting: true,
            actionError: null,
            actionMessage: null,
        });
        try {
            await model.approve(state.value.request.id);
            const updated = toDetailItem({
                ...state.value.request,
                status: SELLER_REQUEST_STATUS.APPROVED,
            });
            state.set({
                ...state.value,
                submitting: false,
                rejectMode: false,
                request: updated,
                actionMessage: `Saved: ${updated.userName} approved as a seller.`,
            });
        } catch (error) {
            state.set({
                ...state.value,
                submitting: false,
                actionError: error?.message || 'Could not approve the seller request.',
            });
        }
    }

    async function confirmReject() {
        if (state.value.submitting || !state.value.request) return;
        const trimmed = state.value.reason.trim();
        if (trimmed.length < MIN_REASON_LENGTH || trimmed.length > MAX_REASON_LENGTH) {
            state.set({
                ...state.value,
                actionError: `Rejection reason must be between ${MIN_REASON_LENGTH} and ${MAX_REASON_LENGTH} characters.`,
            });
            return;
        }
        state.set({
            ...state.value,
            submitting: true,
            actionError: null,
            actionMessage: null,
        });
        try {
            await model.reject(state.value.request.id, trimmed);
            const updated = toDetailItem({
                ...state.value.request,
                status: SELLER_REQUEST_STATUS.DENIED,
                reviewNote: trimmed,
            });
            state.set({
                ...state.value,
                submitting: false,
                rejectMode: false,
                reason: '',
                request: updated,
                actionMessage: `Saved: ${updated.userName} request rejected.`,
            });
        } catch (error) {
            state.set({
                ...state.value,
                submitting: false,
                actionError: error?.message || 'Could not reject the seller request.',
            });
        }
    }

    function clearMessage() {
        state.set({ ...state.value, actionMessage: null });
    }

    return {
        state,
        load,
        retry: () => load(activeId),
        openReject,
        cancelReject,
        setReason,
        approve,
        confirmReject,
        clearMessage,
    };
}

