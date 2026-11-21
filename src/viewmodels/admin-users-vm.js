import { Observable } from '../core/observable.js';
import { adminUsersModel, USER_ROLES } from '../models/admin-users-model.js';

export const ADMIN_USERS_STATUS = Object.freeze({
    LOADING: 'loading',
    READY: 'ready',
    EMPTY: 'empty',
    ERROR: 'error',
});

const PAGE_SIZE = 10;

function toViewItem(row) {
    const role = USER_ROLES.includes(row?.role) ? row.role : 'buyer';
    return {
        id: row?.id,
        name: String(row?.name ?? '').trim() || 'Unnamed user',
        role,
    };
}

/**
 * State and commands for the admin manage-users page (FE-US-20, S3).
 * Role changes go through PATCH /users/{userId}; the row only updates on
 * success, so a failed change reverts the control and shows the error.
 */
export function createAdminUsersVm({ model = adminUsersModel } = {}) {
    let requestToken = 0;

    const state = new Observable({
        status: ADMIN_USERS_STATUS.LOADING,
        users: [],
        page: 1,
        totalPages: 1,
        total: 0,
        savingId: null,
        pendingRole: null,
        actionError: null,
        actionMessage: null,
        error: null,
    });

    async function load({ page = state.value.page } = {}) {
        const token = ++requestToken;
        state.set({
            ...state.value,
            status: ADMIN_USERS_STATUS.LOADING,
            page,
            actionError: null,
            actionMessage: null,
            error: null,
        });
        try {
            const { items, meta } = await model.list({ page, limit: PAGE_SIZE });
            if (token !== requestToken) return;
            state.set({
                status: items.length ? ADMIN_USERS_STATUS.READY : ADMIN_USERS_STATUS.EMPTY,
                users: items.map(toViewItem),
                page: meta.page,
                totalPages: meta.totalPages,
                total: meta.total,
                savingId: null,
                pendingRole: null,
                actionError: null,
                actionMessage: null,
                error: null,
            });
        } catch (error) {
            if (token !== requestToken) return;
            state.set({
                ...state.value,
                status: ADMIN_USERS_STATUS.ERROR,
                users: [],
                savingId: null,
                pendingRole: null,
                error: error?.message || 'The users could not be loaded.',
            });
        }
    }

    /**
     * Changes the role of one row. The row keeps its old role until the
     * server confirms, so INVALID_ROLE / USER_NOT_FOUND revert the control
     * and surface the server message in `actionError`.
     */
    async function changeRole(userId, role) {
        if (state.value.savingId != null) return;
        if (!USER_ROLES.includes(role)) return;
        const id = String(userId);
        state.set({
            ...state.value,
            savingId: id,
            pendingRole: role,
            actionError: null,
            actionMessage: null,
        });
        try {
            const updated = await model.updateRole(id, role);
            if (!updated) throw new Error('The user could not be updated.');
            const targetUser = state.value.users.find((u) => String(u.id) === id);
            const displayName = updated.name ?? targetUser?.name ?? 'User';
            const nextRole = updated.role ?? role;
            state.set({
                ...state.value,
                users: state.value.users.map((user) => (
                    String(user.id) === String(updated.id) ? toViewItem({ ...user, ...updated }) : user
                )),
                savingId: null,
                pendingRole: null,
                actionError: null,
                actionMessage: `Saved: ${displayName} is now ${nextRole}.`,
            });
        } catch (error) {
            state.set({
                ...state.value,
                savingId: null,
                pendingRole: null,
                actionError: error?.message || 'The role could not be changed.',
                actionMessage: null,
            });
        }
    }

    function clearMessage() {
        state.set({ ...state.value, actionMessage: null });
    }

    function setPage(page) {
        return load({ page });
    }

    return {
        state,
        load,
        retry: () => load({ page: state.value.page }),
        changeRole,
        clearMessage,
        setPage,
    };
}
