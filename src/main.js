import './styles/main.css';
import { env } from './config/env.js';
import { Router } from './core/router.js';
import { CartModel } from './services/cart.model.js';
import { CartViewModel } from './viewmodels/cart-view-model.js';
import './ components/navbar/navbar.js';
import './ components/sidebar/sidebar.js';
import './views/cart-view.js';

const app = document.querySelector('#app');
const navbar = document.createElement('qatu-navbar');
const layout = document.createElement('div');
layout.className = 'app-layout';
const sidebar = document.createElement('qatu-sidebar');
const outlet = document.createElement('div');
outlet.className = 'app-content';
layout.append(sidebar, outlet);
app.replaceChildren(navbar, layout);

const cartView = document.createElement('cart-view');
const cartViewModel = new CartViewModel(new CartModel(), cartView);
cartViewModel.start();

const router = new Router({
  '/': () => cartView,
  '/cart': () => cartView,
  /* 
  examples urls
  '/products': () => {
    storeView.removeAttribute('product-id');
    return storeView;
  },
  '/products/:id': ({ params }) => {
    storeView.setAttribute('product-id', params.id);
    return storeView;
  },
  '*': () => notFoundView, */
}, outlet);
router.start();

if (env.debug) {
  console.log('[Qatu] env cargado:', env.appEnv);
}
