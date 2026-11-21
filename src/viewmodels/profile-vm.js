import { Observable } from '../core/observable.js';
import { session } from './session-store.js';
import { sellerRequestModel, SELLER_REQUEST_STATUS } from '../models/seller-request-model.js';
import { USER_ROLES, ROLE_LABELS } from '../config/roles.js';

function buildState(user, sellerRequest = null, loadingRequest = false) {
    const role = user?.role ?? USER_ROLES.BUYER;
    const isActive = user?.isActive !== false;
    const isSeller = role === USER_ROLES.SELLER;
    const sellerProfile = user?.sellerProfile ?? null;
    return {
        user: user
            ? {
                id: String(user.id ?? user.externalId ?? '—'),
                name: user.name ?? 'User',
                email: user.email ?? '',
                role,
                roleLabel: ROLE_LABELS[role] ?? role,
                isActive,
                activeLabel: isActive ? 'Active' : 'Inactive',
                phoneNumber: user.phoneNumber ?? '',
                storeTitle: isSeller
                    ? (sellerProfile?.storeName ?? sellerProfile?.title ?? user.storeTitle ?? user.name ?? 'Seller Store')
                    : null,
                storeDescription: isSeller
                    ? (sellerProfile?.description ?? user.storeDescription ?? 'Verified seller store on Qatu.')
                    : null,
            }
            : null,
        isBuyer: role === USER_ROLES.BUYER,
        isSeller,
        isAdmin: role === USER_ROLES.ADMIN,
        sellerProfile,
        sellerRequest,
        hasSentRequest: sellerRequest?.status === SELLER_REQUEST_STATUS.SENT,
        loadingRequest,
    };
}

export function createProfileVm({
    userObservable = session.user,
    requestModel = sellerRequestModel,
} = {}) {
    let latestRequest = null;
    const state = new Observable(buildState(userObservable?.value ?? null, null, false));

    async function loadSellerStatus() {
        const user = userObservable?.value;
        if (!user || user.role !== USER_ROLES.BUYER) {
            latestRequest = null;
            state.set(buildState(user, null, false));
            return null;
        }

        state.set(buildState(user, latestRequest, true));
        const record = await requestModel.getMyLatest();
        if (userObservable?.value?.id === user.id && userObservable?.value?.externalId === user.externalId) {
            latestRequest = record;
            state.set(buildState(userObservable.value, latestRequest, false));
        }
        return record;
    }

    const unsubscribe = userObservable?.subscribe?.((user) => {
        if (!user) latestRequest = null;
        state.set(buildState(user, latestRequest, false));
        if (user?.role === USER_ROLES.BUYER) {
            loadSellerStatus();
        }
    }) ?? (() => {});

    return {
        state,
        loadSellerStatus,
        dispose: unsubscribe,
    };
}

