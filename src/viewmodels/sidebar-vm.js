import { Observable } from '../core/observable.js';
import { NAV_ITEMS } from '../config/navigation.js';
import { session } from './session-store.js';

function isActive(item, path) {
    return path === item.href || (item.alsoActiveOn ?? []).some((prefix) => path.startsWith(prefix));
}

export function createSidebarVm({ badges = {} } = {}) {
    let path = '/';
    const state = new Observable({ items: [] });

    function compute() {
        const user = session.user.value;

        const items = NAV_ITEMS.map((item) => {
            const requiresAnotherRole = item.roles?.length && !item.roles.includes(user?.role);
            const locked = (Boolean(item.requiresAuth) && !user) || Boolean(requiresAnotherRole);
            const badgeSource = item.badge ? badges[item.badge] : null;

            return {
                id: item.id,
                label: item.label,
                href: item.href,
                locked,
                active: !locked && isActive(item, path),
                badge: locked || !badgeSource ? 0 : badgeSource.value,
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