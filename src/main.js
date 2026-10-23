import './styles/main.css';
import { env } from './config/env.js';
import { createRouter } from './core/router.js';
import { createCatalogVm } from './viewmodels/catalog-vm.js';
import { renderCatalog } from './views/catalog/catalog-view.js';
import { createProductDetailVm } from './viewmodels/product-detail-vm.js';
import { renderProductDetail } from './views/product-detail/product-detail-view.js';
import { renderNotFound } from './views/not-found/not-found-view.js';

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
