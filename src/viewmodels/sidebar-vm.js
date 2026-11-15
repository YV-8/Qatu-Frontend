import { Observable } from '../core/observable.js';
import { NAV_ITEMS } from '../config/navigation.js';
import { ROLE_HOME, USER_ROLES } from '../config/roles.js';
import { session } from './session-store.js';

function isActive(item, path) {
    return path === item.href || (item.alsoActiveOn ?? []).some((prefix) => path.startsWith(prefix));
}

export function createSidebarVm({ badges = {} } = {}) {
    let path = '/';
    const state = new Observable({ items: [] });

    function compute() {
        const user = session.user.value;
        const role = user?.role ?? USER_ROLES.BUYER;

        const items = NAV_ITEMS
            .filter((item) =>
                !item.roles
                || item.roles.includes(role))
            .map((item) => {
                const badgeSource = item.badge ? badges[item.badge] : null;
                const href = item.id !== 'dashboard'
                    ? item.href
                    : user
                        ? ROLE_HOME[user.role] ?? item.href
                        : '/';

                return {
                    id: item.id,
                    icon: item.icon,
                    label: item.label,
                    href,
                    locked: Boolean(item.requiresAuth && !user),
                    active: isActive({ ...item, href }, path),
                    badge: !badgeSource ? 0 : badgeSource.value,
                };
            });

        state.set({ items });
    }

    const unsubscribes = [
        session.user.subscribe(compute),
        ...Object.values(badges).map((source) => source.subscribe(compute)),
    ];

    compute();

    return {
        state,
        setPath(newPath) {
            path = newPath;
            compute();
        },
        dispose() {
            unsubscribes.forEach((off) => off());
        },
    };
}