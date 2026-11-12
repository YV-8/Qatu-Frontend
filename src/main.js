import './styles/main.css';
import { env } from './config/env.js';
import { Router } from './core/router.js';
import { createViewMounter } from './core/view-mounter.js';
import { createShell } from './app/shell.js';
import { createRoutes } from './app/routes.js';
import { createCartViewModel } from './viewmodels/cart-vm.js';
import { session } from './viewmodels/session-store.js';

/**
 * Section Hardcode
 */
import { setAuthTokenProvider } from './core/http-client.js';
import {
  setImageStorageAccessTokenProvider,
} from './models/image-storage-model.js';
const TEMP_ACCESS_TOKEN = '<Token access>';

const tokenProvider = () => TEMP_ACCESS_TOKEN;

setImageStorageAccessTokenProvider(tokenProvider);
setAuthTokenProvider(tokenProvider);
/**
 * End Section Hardcode
 */

session.user.set({ id: 1, name: 'Demo', role: 'seller' });
const cartViewModel = createCartViewModel();
const { outlet } = createShell(document.querySelector('#app'), {
  badges: { cart: cartViewModel.count },
});
const mounter = createViewMounter();

const router = new Router(
  createRoutes({ mounter, navigate: (url) => router.navigate(url), cartViewModel }),
  outlet,
);

router.start();

if (env.debug) {
  console.log('[Qatu] env loaded:', env.appEnv);
}