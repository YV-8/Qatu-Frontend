import { Observable } from '../core/observable.js';
import { session } from './session-store.js';
import { sellerRequestModel } from '../models/seller-request-model.js';

export const SELLER_REQUEST_VM_STATUS = Object.freeze({
    IDLE: 'idle',
    SUBMITTING: 'submitting',
    SUCCESS: 'success',
    ERROR: 'error',
});

export const URL_FIELD_COUNT = 3;
export const DESCRIPTION_MIN_LENGTH = 10;
export const DESCRIPTION_MAX_LENGTH = 500;

export function validateTitle(value) {
    const text = String(value ?? '').trim();
    if (!text) return null; // Optional: falls back to the user's account name
    if (text.length < 3) {
        return 'Title must be at least 3 characters, or leave it blank to use your user name.';
    }
    return null;
}

export function validateUrl(value) {
    const raw = String(value ?? '').trim();
    if (!raw) return null; // Optional field
    if (!/^https?:\/\//i.test(raw)) {
        return 'URL must start with http:// or https:// (e.g. https://example.com).';
    }
    try {
        const parsed = new URL(raw);
        if (!['http:', 'https:'].includes(parsed.protocol)) {
            return 'URL must use http:// or https://.';
        }
        const host = parsed.hostname;
        if (!host || !host.includes('.') || host.startsWith('.') || host.endsWith('.')) {
            return 'Enter a valid URL domain (e.g. https://example.com).';
        }
        return null;
    } catch {
        return 'Enter a valid URL starting with http:// or https:// (e.g. https://example.com).';
    }
}

export function validateSellerRequestDescription(value) {
    const text = String(value ?? '').trim();
    if (!text) {
        return 'Description is required. Tell us what you plan to sell on Qatu.';
    }
    if (text.length < DESCRIPTION_MIN_LENGTH) {
        return `Please enter at least ${DESCRIPTION_MIN_LENGTH} characters.`;
    }
    if (text.length > DESCRIPTION_MAX_LENGTH) {
        return `Description must be ${DESCRIPTION_MAX_LENGTH} characters or fewer.`;
    }
    return null;
}

const emptyUrlErrors = () => Array(URL_FIELD_COUNT).fill(null);

export function createSellerRequestVm({
    userObservable = session.user,
    requestModel = sellerRequestModel,
} = {}) {
    const snapshot = (overrides = {}) => ({
        status: SELLER_REQUEST_VM_STATUS.IDLE,
        applicantName: userObservable?.value?.name ?? 'Buyer',
        applicantEmail: userObservable?.value?.email ?? '',
        titleError: null,
        urlErrors: emptyUrlErrors(),
        fieldError: null,
        submitError: null,
        isConflict: false,
        submittedRequest: null,
        ...overrides,
    });

    const state = new Observable(snapshot());

    const unsubscribe = userObservable?.subscribe?.((user) => {
        state.set({
            ...state.value,
            applicantName: user?.name ?? 'Buyer',
            applicantEmail: user?.email ?? '',
        });
    }) ?? (() => {});

    function clearFieldError() {
        const current = state.value;
        const hasUrlErrors = current.urlErrors?.some(Boolean);
        if (!current.titleError && !hasUrlErrors && !current.fieldError && !current.submitError) {
            return;
        }
        state.set({
            ...current,
            titleError: null,
            urlErrors: emptyUrlErrors(),
            fieldError: null,
            submitError: null,
            isConflict: false,
            status: current.status === SELLER_REQUEST_VM_STATUS.ERROR
                ? SELLER_REQUEST_VM_STATUS.IDLE
                : current.status,
        });
    }

    async function submit({ title, urls = [], description } = {}) {
        const normalizedUrls = Array.from({ length: URL_FIELD_COUNT }, (_, i) =>
            String(urls?.[i] ?? '').trim());
        const titleError = validateTitle(title);
        const urlErrors = normalizedUrls.map((item) => validateUrl(item));
        const fieldError = validateSellerRequestDescription(description);

        if (titleError || urlErrors.some(Boolean) || fieldError) {
            state.set({
                ...state.value,
                status: SELLER_REQUEST_VM_STATUS.ERROR,
                titleError,
                urlErrors,
                fieldError,
                submitError: null,
                isConflict: false,
            });
            return false;
        }

        state.set({
            ...state.value,
            status: SELLER_REQUEST_VM_STATUS.SUBMITTING,
            titleError: null,
            urlErrors: emptyUrlErrors(),
            fieldError: null,
            submitError: null,
            isConflict: false,
        });

        try {
            const filledUrls = normalizedUrls.filter(Boolean);
            const effectiveTitle = String(title ?? '').trim()
                || (userObservable?.value?.name ?? 'Buyer');
            const submittedRequest = await requestModel.submit({
                title: effectiveTitle,
                urls: filledUrls,
                description,
            });
            state.set({
                ...state.value,
                status: SELLER_REQUEST_VM_STATUS.SUCCESS,
                titleError: null,
                urlErrors: emptyUrlErrors(),
                fieldError: null,
                submitError: null,
                isConflict: false,
                submittedRequest,
            });
            return true;
        } catch (error) {
            state.set({
                ...state.value,
                status: SELLER_REQUEST_VM_STATUS.ERROR,
                titleError: null,
                urlErrors: emptyUrlErrors(),
                fieldError: null,
                submitError: error?.message || 'Could not submit your seller application.',
                isConflict: Boolean(error?.isConflict || error?.status === 409),
            });
            return false;
        }
    }

    return {
        state,
        clearFieldError,
        submit,
        dispose: unsubscribe,
    };
}
