import './styles/main.css';
import { env } from './config/env.js';
import { Router } from './core/router.js';
import { createViewMounter } from './core/view-mounter.js';
import { createShell } from './app/shell.js';
import { createRoutes } from './app/routes.js';
import { createCartViewModel } from './viewmodels/cart-vm.js';
import { session, clearLegacySession, getBuyerAuthToken } from './viewmodels/session-store.js';
import { setImageStorageAccessTokenProvider } from './models/image-storage-model.js';
import { setAuthLifecycleHandlers } from './core/http-client.js';
import { rememberPage } from './core/return-to.js';
import { showToast } from './core/toast.js';
import { authModel } from './models/auth-model.js';

/**
 * Route policy (S1): routes with meta require a session, and `roles`
 * restricts the route to those roles. Redirect targets are unguarded routes.
 */
function routeGuard({ meta }) {
    if (!meta) return null;
    const user = session.user.value;
    if (meta.requiresAuth && !user) return '/login';
    if (!user) return '/login';
    if (meta.roles?.length && !meta.roles.includes(user.role)) return '/';
    return null;
}

setImageStorageAccessTokenProvider(getBuyerAuthToken);
clearLegacySession();

const cartViewModel = createCartViewModel();
const { outlet } = createShell(document.querySelector('#app'), {
  badges: { cart: cartViewModel.count },
  navigate: (url, options) => router.navigate(url, options),
});
const mounter = createViewMounter();

const router = new Router(
  createRoutes({ mounter, navigate: (url, options) => router.navigate(url, options), cartViewModel }),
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

// Leaving the session or changing role while on a private route must leave that workspace immediately.
session.user.subscribe(() => {
    const matched = router.match(window.location.pathname);
    if (!matched?.meta) return;
    const redirect = routeGuard({ meta: matched.meta });
    if (redirect) router.navigate(redirect, { replace: true });
});

// Re-run guard when restored from browser back-forward cache so logged-out Back never exposes private DOM.
window.addEventListener('pageshow', (event) => {
    if (event.persisted) router.render();
});

router.start();

if (env.debug) {
  console.log('[Qatu] env loaded:', env.appEnv);
}
