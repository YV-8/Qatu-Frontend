import { Observable } from '../core/observable.js';
import { session } from './session-store.js';
import { sellerRequestModel } from '../models/seller-request-model.js';
import { SOCIAL_NETWORKS } from '../config/social-networks.js';

export const SELLER_REQUEST_VM_STATUS = Object.freeze({
    IDLE: 'idle',
    SUBMITTING: 'submitting',
    SUCCESS: 'success',
    ERROR: 'error',
});

export const URL_FIELD_COUNT = 4;
export const PHONE_MAX_LENGTH = 30;
export const DESCRIPTION_MIN_LENGTH = 10;
export const DESCRIPTION_MAX_LENGTH = 500;

const VALID_NETWORK_NAMES = new Set(SOCIAL_NETWORKS.map((item) => item.name.toLowerCase()));

export function validateTitle(value) {
    const text = String(value ?? '').trim();
    if (!text) return null; // Optional: falls back to the user's account name
    if (text.length < 3) {
        return 'Title must be at least 3 characters, or leave it blank to use your user name.';
    }
    if (text.length > 100) {
        return 'Title cannot exceed 100 characters.';
    }
    return null;
}

export function validatePhoneNumber(value) {
    const text = String(value ?? '').trim();
    if (!text) {
        return 'Phone number is required.';
    }
    if (text.length > PHONE_MAX_LENGTH) {
        return `Phone number cannot exceed ${PHONE_MAX_LENGTH} characters.`;
    }
    return null;
}

export function validateUrl(value) {
    const raw = String(value ?? '').trim();
    if (!raw) return null; // Optional field
    if (!/^https?:\/\//i.test(raw)) {
        return 'URL must start with http:// or https:// (e.g. https://instagram.com/yourstore).';
    }
    try {
        const parsed = new URL(raw);
        if (!['http:', 'https:'].includes(parsed.protocol)) {
            return 'URL must use http:// or https://.';
        }
        const host = parsed.hostname;
        if (!host || !host.includes('.') || host.startsWith('.') || host.endsWith('.')) {
            return 'Enter a valid URL domain (e.g. https://instagram.com/yourstore).';
        }
        return null;
    } catch {
        return 'Enter a valid URL starting with http:// or https://.';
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

export function createSellerRequestVm({
    userObservable = session.user,
    requestModel = sellerRequestModel,
} = {}) {
    const snapshot = (overrides = {}) => ({
        status: SELLER_REQUEST_VM_STATUS.IDLE,
        applicantName: userObservable?.value?.name ?? 'Buyer',
        applicantEmail: userObservable?.value?.email ?? '',
        titleError: null,
        phoneError: null,
        socialErrors: [],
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
        const hasSocialErrors = current.socialErrors?.some(Boolean);
        if (
            !current.titleError
            && !current.phoneError
            && !hasSocialErrors
            && !current.fieldError
            && !current.submitError
        ) {
            return;
        }
        state.set({
            ...current,
            titleError: null,
            phoneError: null,
            socialErrors: [],
            fieldError: null,
            submitError: null,
            isConflict: false,
            status: current.status === SELLER_REQUEST_VM_STATUS.ERROR
                ? SELLER_REQUEST_VM_STATUS.IDLE
                : current.status,
        });
    }

    async function submit({ title, phoneNumber, socialNetworks = [], description } = {}) {
        const titleError = validateTitle(title);
        const phoneError = validatePhoneNumber(phoneNumber);
        const fieldError = validateSellerRequestDescription(description);

        const normalizedSocials = (Array.isArray(socialNetworks) ? socialNetworks : []).map((item) => ({
            name: String(item?.name ?? '').trim(),
            url: String(item?.url ?? '').trim(),
        }));

        const seenNames = new Set();
        const socialErrors = normalizedSocials.map((item) => {
            if (!item.url) return null;
            if (!VALID_NETWORK_NAMES.has(item.name.toLowerCase())) {
                return 'Select Instagram, TikTok, X, or Facebook.';
            }
            const urlErr = validateUrl(item.url);
            if (urlErr) return urlErr;
            const key = item.name.toLowerCase();
            if (seenNames.has(key)) {
                return `You can only add ${item.name} once.`;
            }
            seenNames.add(key);
            return null;
        });

        if (titleError || phoneError || socialErrors.some(Boolean) || fieldError) {
            state.set({
                ...state.value,
                status: SELLER_REQUEST_VM_STATUS.ERROR,
                titleError,
                phoneError,
                socialErrors,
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
            phoneError: null,
            socialErrors: [],
            fieldError: null,
            submitError: null,
            isConflict: false,
        });

        try {
            const filledSocials = normalizedSocials.filter((item) => item.url);
            const effectiveTitle = String(title ?? '').trim()
                || (userObservable?.value?.name ?? 'Buyer');
            const submittedRequest = await requestModel.submit({
                title: effectiveTitle,
                phoneNumber: String(phoneNumber ?? '').trim(),
                socialNetworks: filledSocials,
                description,
            });
            state.set({
                ...state.value,
                status: SELLER_REQUEST_VM_STATUS.SUCCESS,
                titleError: null,
                phoneError: null,
                socialErrors: [],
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
                phoneError: null,
                socialErrors: [],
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
