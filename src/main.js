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

const app = document.querySelector('#app');

// Desuscribe la vista anterior antes de montar la siguiente (sin fugas
// de suscripciones). COMPARTIDO: coordinar cambios en MR.
let disposeView = null;
function mount(render) {
  if (typeof disposeView === 'function') disposeView();
  disposeView = render(app) ?? null;
}

// Se asigna antes de router.start(); los handlers lo usan por cierre.
let router;

const routes = [
  {
    pattern: '/',
    handler: () => {
      const vm = createCatalogVm();
      mount((root) => renderCatalog(root, vm));
      vm.load(1);
    },
  },
  {
    pattern: '/products',
    handler: () => {
      const vm = createCatalogVm();
      mount((root) => renderCatalog(root, vm));
      vm.load(1);
    },
  },
  {
    pattern: '/products/:id',
    handler: ({ id }) => {
      const vm = createProductDetailVm();
      // FE-US-13 AC3: producto inexistente → pantalla 404 (navegación real)
      const unsubscribe = vm.state.subscribe((state) => {
        if (state.status === 'notfound') {
          unsubscribe();
          router.navigate('/404', { replace: true });
        }
      });
      mount((root) => {
        const disposeDetail = renderProductDetail(root, vm);
        return () => {
          unsubscribe();
          disposeDetail();
        };
      });
      vm.load(id);
    },
  },
  {
    pattern: '/404',
    handler: () => {
      mount((root) =>
        renderNotFound(root, {
          title: 'Producto no encontrado',
          message: 'El producto que buscás no existe o fue eliminado del catálogo.',
        })
      );
    },
  },
  {
    // Ruta desconocida → pantalla 404 genérica
    pattern: '*',
    handler: () => mount((root) => renderNotFound(root)),
  },
];

router = createRouter({
  routes,
  onNavigate: () => window.scrollTo(0, 0),
});
router.start();
