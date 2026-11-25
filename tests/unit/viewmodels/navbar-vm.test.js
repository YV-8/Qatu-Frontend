import { http } from '../../../src/core/http-client.js';
import { supabase } from '../../../src/core/supabase-client.js';
import { authModel } from '../../../src/models/auth-model.js';
import { createNavbarVm } from '../../../src/viewmodels/navbar-vm.js';
import { clearSession } from '../../../src/viewmodels/session-store.js';

describe('navbar-vm', () => {
    const originalGet = http.get;
    const originalSignIn = supabase.auth.signInWithPassword;

    afterEach(() => {
        http.get = originalGet;
        supabase.auth.signInWithPassword = originalSignIn;
        clearSession();
    });

    afterAll(async () => {
        await supabase.auth.stopAutoRefresh?.();
    });

    test('el navbar prioriza el nombre real del perfil de Supabase por encima del prefijo del correo', async () => {
        supabase.auth.signInWithPassword = async () => ({
            data: {
                session: {
                    access_token: 'jwt-real-name',
                    user: {
                        id: 'sub-99',
                        email: 'marce@qatu.com',
                        user_metadata: { full_name: 'Marcela Perez' },
                    },
                },
                user: {
                    id: 'sub-99',
                    email: 'marce@qatu.com',
                    user_metadata: { full_name: 'Marcela Perez' },
                },
            },
            error: null,
        });
        http.get = async () => ({
            userId: 99,
            displayName: 'marce',
            role: 'Seller',
        });

        const navbarVm = createNavbarVm();
        await authModel.login({ email: 'marce@qatu.com', password: 'secret' });

        expect(navbarVm.state.value.isAuthenticated).toBe(true);
        expect(navbarVm.state.value.userName).toBe('Marcela Perez');
        expect(navbarVm.state.value.role).toBe('seller');
        navbarVm.dispose();
    });
});

