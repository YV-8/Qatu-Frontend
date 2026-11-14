import './styles/main.css';
import { env } from './config/env.js';
import { Router } from './core/router.js';
import { createViewMounter } from './core/view-mounter.js';
import { createShell } from './app/shell.js';
import { createRoutes } from './app/routes.js';
import { createCartViewModel } from './viewmodels/cart-vm.js';
<<<<<<< HEAD
import { session, restoreSession } from './viewmodels/session-store.js';
import { authModel } from './models/auth-model.js';
import { setImageStorageAccessTokenProvider } from './models/image-storage-model.js';
=======
import { session, clearLegacySession } from './viewmodels/session-store.js';
>>>>>>> c0b2346 (feat: update session management to clear legacy sessions and improve user state handling)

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

<<<<<<< HEAD
setImageStorageAccessTokenProvider(() => '<Token access>');
=======
/**
 * Section Hardcode (temporary POC: image uploads only).
 * The API auth token is NOT hardcoded here — session-store registers the
 * real JWT provider, and a fake one would override it on every request.
 */
import {
  setImageStorageAccessTokenProvider,
} from './models/image-storage-model.js';
const TEMP_ACCESS_TOKEN = '<Token access>';

const tokenProvider = () => TEMP_ACCESS_TOKEN;

setImageStorageAccessTokenProvider(tokenProvider);
/**
 * End Section Hardcode
 */

clearLegacySession();

>>>>>>> c0b2346 (feat: update session management to clear legacy sessions and improve user state handling)
const cartViewModel = createCartViewModel();
const { outlet } = createShell(document.querySelector('#app'), {
  badges: { cart: cartViewModel.count },
  navigate: (url) => router.navigate(url),
});
const mounter = createViewMounter();

const router = new Router(
  createRoutes({ mounter, navigate: (url) => router.navigate(url), cartViewModel }),
  outlet,
  { guard: routeGuard },
);

// Leaving the session while on an admin route must leave the admin workspace too.
session.user.subscribe((user) => {
    const path = window.location.pathname;
    if (!path.startsWith('/admin')) return;
    if (!user) router.navigate('/login', { replace: true });
    else if (user.role !== 'admin') router.navigate('/', { replace: true });
});

router.start();

if (env.debug) {
  console.log('[Qatu] env loaded:', env.appEnv);
}
