import './styles/main.css';
import { env } from './config/env.js';
import { Router } from './core/router.js';
import { createViewMounter } from './core/view-mounter.js';
import { createShell } from './app/shell.js';
import { createRoutes } from './app/routes.js';
import { createCartViewModel } from './viewmodels/cart-vm.js';
import { ROLE_HOME, ROUTE_ROLES } from './config/roles.js';
import { session } from './viewmodels/session-store.js';

const cartViewModel = createCartViewModel();
const { outlet } = createShell(document.querySelector('#app'), {
  badges: { cart: cartViewModel.count },
  navigate: (url) => router.navigate(url),
});
const mounter = createViewMounter();

const router = new Router(
  createRoutes({ mounter, navigate: (url) => router.navigate(url), cartViewModel }),
  outlet,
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
);

router.start();

if (env.debug) {
  console.log('[Qatu] env loaded:', env.appEnv);
}