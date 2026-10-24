import './styles/main.css';
import { env } from './config/env.js';
import { Router } from './core/router.js';
import { createCartViewModel } from './viewmodels/cart-view-model.js';
import { createCatalogVm } from './viewmodels/catalog-vm.js';
import { createProductDetailVm, DETAIL_STATUS } from './viewmodels/product-detail-vm.js';
import { renderCatalog } from './views/catalog/catalog-view.js';
import { renderProductDetail } from './views/product-detail/product-detail-view.js';
import { renderNotFound } from './views/not-found/not-found-view.js';
import './components/navbar/navbar.js';
import './components/sidebar/sidebar.js';
import './components/cart/cart-item.js';
import './views/cart/cart-view.js';

const app = document.querySelector('#app');
const navbar = document.createElement('qatu-navbar');
const layout = document.createElement('div');
layout.className = 'app-layout';
const sidebar = document.createElement('qatu-sidebar');
const outlet = document.createElement('div');
outlet.className = 'app-content';
layout.append(sidebar, outlet);
app.replaceChildren(navbar, layout);

let disposeCurrentView = null;

function mountView(render) {
  if (typeof disposeCurrentView === 'function') disposeCurrentView();

  const root = document.createElement('div');
  disposeCurrentView = render(root) ?? null;
  return root;
}

const cartView = document.createElement('cart-view');
const cartViewModel = createCartViewModel();
cartView.addEventListener('cart-action', (event) => {
  cartViewModel.handleAction(event.detail);
});
cartViewModel.state.subscribe((cart) => {
  cartView.cart = cart;
});
cartView.cart = cartViewModel.state.value;

let router;
router = new Router({
  '/': () => {
    const viewModel = createCatalogVm();
    return mountView((root) => {
      const dispose = renderCatalog(root, viewModel);
      viewModel.load(1);
      return dispose;
    });
  },
  '/products': () => {
    const viewModel = createCatalogVm();
    return mountView((root) => {
      const dispose = renderCatalog(root, viewModel);
      viewModel.load(1);
      return dispose;
    });
  },
  '/products/:id': ({ params }) => {
    const viewModel = createProductDetailVm();
    return mountView((root) => {
      const disposeDetail = renderProductDetail(root, viewModel);
      const unsubscribeNotFound = viewModel.state.subscribe((state) => {
        if (state.status === DETAIL_STATUS.NOT_FOUND) {
          router.navigate('/404');
        }
      });

      viewModel.load(params.id);
      return () => {
        disposeDetail();
        unsubscribeNotFound();
      };
    });
  },
  '/cart': () => {
    if (typeof disposeCurrentView === 'function') disposeCurrentView();
    disposeCurrentView = null;
    return cartView;
  },
  '/404': () => mountView((root) => {
    renderNotFound(root, {
      title: 'Producto no encontrado',
      message: 'El producto que buscás no existe o fue eliminado del catálogo.',
    });
  }),
  '*': () => mountView((root) => renderNotFound(root)),
}, outlet);
router.start();

if (env.debug) {
  console.log('[Qatu] env cargado:', env.appEnv);
}
