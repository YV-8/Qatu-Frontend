import './styles/main.css';
import { env } from './config/env.js';

const app = document.querySelector('#app');
app.textContent = `Qatu - ambiente: ${env.appEnv}`;

if (env.debug) {
  console.log('[Qatu] env cargado:', env.appEnv);
}
