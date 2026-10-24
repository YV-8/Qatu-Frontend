import { createCartViewModel } from '../viewmodels/cart-view-model.js';
import { createCatalogVm } from '../viewmodels/catalog-vm.js';
import { createProductDetailVm, DETAIL_STATUS } from '../viewmodels/product-detail-vm.js';
import { renderCatalog } from '../views/catalog/catalog-view.js';
import { renderProductDetail } from '../views/product-detail/product-detail-view.js';
import { renderNotFound } from '../views/not-found/not-found-view.js';
import { renderPlaceholderView } from '../views/placeholder/placeholder-view.js';
import '../components/cart/cart-item.js';
import '../views/cart/cart-view.js';

/** conserve the cart page future local store */
function createCartPage() {
    const cartView = document.createElement('cart-view');
    const cartViewModel = createCartViewModel();

    cartView.addEventListener('cart-action', (event) => {
        cartViewModel.handleAction(event.detail);
    });
    cartViewModel.state.subscribe((cart) => {
        cartView.cart = cart;
    });
    cartView.cart = cartViewModel.state.value;

    return cartView;
}

export function createRoutes({ mounter, navigate }) {
    const cartPage = createCartPage();

    const catalogPage = () => {
        const viewModel = createCatalogVm();
        return mounter.mount((root) => {
            const dispose = renderCatalog(root, viewModel);
            viewModel.load(1);
            return dispose;
        });
    };

    const placeholderPage = (title) => () =>
        mounter.mount((root) => renderPlaceholder(root, title));

    return {
        '/': catalogPage,
        '/products': catalogPage,

        '/products/:id': ({ params }) => {
            const viewModel = createProductDetailVm();
            return mounter.mount((root) => {
                const disposeDetail = renderProductDetail(root, viewModel);
                const unsubscribeNotFound = viewModel.state.subscribe((state) => {
                    if (state.status === DETAIL_STATUS.NOT_FOUND) navigate('/404');
                });

                viewModel.load(params.id);
                return () => {
                    disposeDetail();
                    unsubscribeNotFound();
                };
            });
        },

        '/cart': () => {
            mounter.clear();
            return cartPage;
        },

        // NO TIENEN PANTALLA PROPIA, SE MUESTRA UN PLACEHOLDER
        '/chat': placeholderPage('Chat'),
        '/notifications': placeholderPage('Notifications'),
        '/statistics': placeholderPage('Statistics'),
        '/orders': placeholderPage('Purchase history'),
        '/login': placeholderPage('Log in'),
        '/signup': placeholderPage('Sign up'),

        '/404': () =>
            mounter.mount((root) => {
                renderNotFound(root, {
                    title: 'Producto no encontrado',
                    message: 'El producto que buscás no existe o fue eliminado del catálogo.',
                });
            }),

        '*': () => mounter.mount((root) => renderNotFound(root)),
    };
}