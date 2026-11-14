import './styles/main.css';
import { env } from './config/env.js';
import { Router } from './core/router.js';
import { createViewMounter } from './core/view-mounter.js';
import { createShell } from './app/shell.js';
import { createRoutes } from './app/routes.js';
import { createCartViewModel } from './viewmodels/cart-vm.js';
<<<<<<< HEAD
import { ROLE_HOME, ROUTE_ROLES } from './config/roles.js';
import { session } from './viewmodels/session-store.js';
=======
import { session, restoreSession } from './viewmodels/session-store.js';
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
>>>>>>> a41a7ba (feat(router): role-based route guard and admin workspace routes)

const cartViewModel = createCartViewModel();
const { outlet } = createShell(document.querySelector('#app'), {
  badges: { cart: cartViewModel.count },
  navigate: (url) => router.navigate(url),
});
const mounter = createViewMounter();

// Restore the saved JWT before the first route so the guard sees the role.
restoreSession();

const router = new Router(
  createRoutes({ mounter, navigate: (url) => router.navigate(url), cartViewModel }),
  outlet,
<<<<<<< HEAD
  {
    authorize: (pattern) => {
      const allowedRoles = ROUTE_ROLES[pattern];
      if (!allowedRoles) return null;
      const user = session.user.value;
      if (!user) return '/login';
      return allowedRoles.includes(user.role)
        ? null
        : ROLE_HOME[user.role] ?? '/login';
    },
    clearView: () => mounter.clear(),
  },
=======
  { guard: routeGuard },
>>>>>>> a41a7ba (feat(router): role-based route guard and admin workspace routes)
);

// Leaving the session while on an admin route must leave the admin workspace too.
session.user.subscribe((user) => {
    const path = window.location.pathname;
    if (!path.startsWith('/admin')) return;
    if (!user) router.navigate('/login', { replace: true });
    else if (user.role !== 'admin') router.navigate('/', { replace: true });
});

router.start();

// Async hydration: GET /me validates the stored token (401 clears the session).
authModel.hydrate();

if (env.debug) {
  console.log('[Qatu] env loaded:', env.appEnv);
}
