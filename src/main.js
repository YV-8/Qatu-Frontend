import './styles/main.css';
import { env } from './config/env.js';
import { Router } from './core/router.js';
import { createViewMounter } from './core/view-mounter.js';
import { createShell } from './app/shell.js';
import { createRoutes } from './app/routes.js';

const { outlet } = createShell(document.querySelector('#app'));
const mounter = createViewMounter();

const router = new Router(
  createRoutes({ mounter, navigate: (url) => router.navigate(url) }),
  outlet,
);
router.start();

if (env.debug) {
  console.log('[Qatu] env loaded:', env.appEnv);
}