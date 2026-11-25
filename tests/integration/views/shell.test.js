import { supabase } from '../../../src/core/supabase-client.js';
import { session } from '../../../src/viewmodels/session-store.js';
import { createShell } from '../../../src/app/shell.js';

describe('shell theme & session integration', () => {
    const originalSignOut = supabase.auth.signOut;

    afterEach(() => {
        supabase.auth.signOut = originalSignOut;
        session.user.set(null);
        delete document.documentElement.dataset.role;
    });

    afterAll(async () => {
        await supabase.auth.stopAutoRefresh?.();
    });

    test('el tema sigue la sesión y vuelve al comprador al cerrar sesión', async () => {
        supabase.auth.signOut = async () => ({ error: null });

        const root = document.createElement('div');
        const destinations = [];
        createShell(root, {
            navigate: (url, options) => destinations.push({ url, options }),
        });

        expect(document.documentElement.dataset.role).toBe('buyer');

        session.user.set({ role: 'seller' });
        expect(document.documentElement.dataset.role).toBe('seller');

        session.user.set({ role: 'admin' });
        expect(document.documentElement.dataset.role).toBe('admin');

        const navbar = root.querySelector('qatu-navbar');
        navbar.dispatchEvent(new CustomEvent('profile'));
        navbar.dispatchEvent(new CustomEvent('logout'));
        await new Promise((resolve) => setTimeout(resolve, 0));

        expect(document.documentElement.dataset.role).toBe('buyer');
        expect(session.user.value).toBeNull();
        expect(destinations).toEqual([
            { url: '/profile', options: undefined },
            { url: '/', options: { replace: true } },
        ]);
    });
});

