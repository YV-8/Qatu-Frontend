import './styles/main.css';
import { env } from './config/env.js';
import { Router } from './core/router.js';
import { createViewMounter } from './core/view-mounter.js';
import { createShell } from './app/shell.js';
import { createRoutes } from './app/routes.js';
import { createCartViewModel } from './viewmodels/cart-vm.js';
import { createAuthVm, AUTH_STATUS } from './viewmodels/auth-vm.js';
import { session, clearLegacySession, getBuyerAuthToken } from './viewmodels/session-store.js';
import { setImageStorageAccessTokenProvider } from './models/image-storage-model.js';
import { setAuthLifecycleHandlers } from './core/http-client.js';
import { rememberPage, consumeReturnTo } from './core/return-to.js';
import { showToast } from './core/toast.js';
import { authModel } from './models/auth-model.js';

const INITIAL_SESSION_WAIT_MS = 1500;

/**
 * Route policy (S1): private routes require a session (and optional roles);
 * guest-only routes (/login, /signup) redirect authenticated users out unless a submit is in progress.
 */
function routeGuard({ meta }) {
    if (!meta) return null;
    const user = session.user.value;
    if (meta.guestOnly) {
        if (!user || authVm.state.value.status === AUTH_STATUS.SUBMITTING) return null;
        const returnTo = consumeReturnTo();
        return user.role === 'admin' && !returnTo.startsWith('/admin') ? '/admin' : returnTo;
    }
    if (!user) return '/login';
    if (meta.roles?.length && !meta.roles.includes(user.role)) return '/';
    return null;
}

setImageStorageAccessTokenProvider(getBuyerAuthToken);
clearLegacySession();

const authVm = createAuthVm();
const cartViewModel = createCartViewModel();
const { outlet } = createShell(document.querySelector('#app'), {
  badges: { cart: cartViewModel.count },
  navigate: (url, options) => router.navigate(url, options),
});
const mounter = createViewMounter();

const router = new Router(
  createRoutes({
    mounter,
    navigate: (url, options) => router.navigate(url, options),
    cartViewModel,
    authVm,
  }),
  outlet,
  { guard: routeGuard },
);

setAuthLifecycleHandlers({
    refresh: () => authModel.refreshSession(),
    onExpired: async () => {
        rememberPage(`${window.location.pathname}${window.location.search}${window.location.hash}`);
        showToast('Your session has expired. Please sign in again.', {
            tone: 'warning',
            duration: 4500,
        });
        await authModel.signOut({ preserveReturnTo: true });
        if (window.location.pathname !== '/login') {
            router.navigate('/login', { replace: true });
        }
    },
});

// Leaving/restoring the session or changing role updates protected or guest-only views immediately.
session.user.subscribe(() => {
    const matched = router.match(window.location.pathname);
    if (!matched?.meta) return;
    const redirect = routeGuard({ meta: matched.meta });
    if (redirect && redirect !== window.location.pathname) {
        router.navigate(redirect, { replace: true });
    }
});

// Re-run guard when restored from browser back-forward cache so logged-out Back never exposes private DOM.
window.addEventListener('pageshow', (event) => {
    if (event.persisted) router.render();
});

async function startApp() {
    const authReady = authVm.init().catch(() => null);
    // Restores persisted Supabase session before first route guard so reloading /profile keeps the route.
    await Promise.race([
        authReady,
        new Promise((resolve) => setTimeout(resolve, INITIAL_SESSION_WAIT_MS)),
    ]);
    router.start();
}

startApp();

if (env.debug) {
  console.log('[Qatu] env loaded:', env.appEnv);
}
