import { createCatalogVm } from '../viewmodels/catalog-vm.js';
import { createProductDetailVm, DETAIL_STATUS } from '../viewmodels/product-detail-vm.js';
import { renderCatalog } from '../views/catalog/catalog-view.js';
import { renderProductDetail } from '../views/product-detail/product-detail-view.js';
import { renderNotFound } from '../views/not-found/not-found-view.js';
import { renderPlaceholderView } from '../views/placeholder/placeholder-view.js';
import '../components/cart/cart-item.js';
import '../views/cart/cart-view.js';
import { createPurchaseConfirmationVm } from '../viewmodels/purchase-confirmation-vm.js';
import '../views/purchase-confirmation/purchase-confirmation-view.js';
import { createAddToCart } from './cart-actions.js';
import { CATALOG_SORT_OPTIONS, SORT_OPTIONS } from '../models/product-sort-options.js';

/** conserve the cart page future local store */
function createCartPage(cartViewModel) {
    const cartView = document.createElement('cart-view');
    cartView.addEventListener('cart-action', (event) => {
        cartViewModel.handleAction(event.detail);
    });
    cartViewModel.state.subscribe((cart) => {
        cartView.cart = cart;
    });
    cartView.cart = cartViewModel.state.value;

    return cartView;
}

export function createRoutes({ mounter, navigate, cartViewModel }) {
    const cartPage = createCartPage(cartViewModel);
    const purchaseVm = createPurchaseConfirmationVm({ cartViewModel });
    const addToCart = createAddToCart({ cartViewModel, navigate });

    const catalogPage = ({ query } = {}) => {
        const requestedSort = query?.sort;
        const category = query?.categoryId ?? '';
        const minPrice = query?.minPrice ?? '';
        const maxPrice = query?.maxPrice ?? '';
        const sort = CATALOG_SORT_OPTIONS.some((option) => option.value === requestedSort)
            ? requestedSort
            : SORT_OPTIONS.NEWEST;
        const url = new URL(window.location.href);
        if (url.searchParams.get('sort') !== sort) {
            url.searchParams.set('sort', sort);
            const path = `${url.pathname}${url.search}${url.hash}`;
            window.history.replaceState(window.history.state, '', path);
        }

        const viewModel = createCatalogVm({ sort, category, minPrice, maxPrice });
        return mounter.mount((root) => {
            const dispose = renderCatalog(root, viewModel, {
                onAddToCart: addToCart,
                onSortChange: (nextSort) => {
                    const destination = new URL(window.location.href);
                    destination.searchParams.set('sort', nextSort);
                    const path = `${destination.pathname}${destination.search}${destination.hash}`;
                    window.history.pushState({ path }, '', path);
                },
                onCategoryChange: (categoryId) => {
                    const destination = new URL(window.location.href);
                    if (categoryId) destination.searchParams.set('categoryId', categoryId);
                    else destination.searchParams.delete('categoryId');
                    const path = `${destination.pathname}${destination.search}${destination.hash}`;
                    window.history.pushState({ path }, '', path);
                },
                onPriceChange: ({ minPrice: nextMin, maxPrice: nextMax }) => {
                    const destination = new URL(window.location.href);
                    if (nextMin !== '') destination.searchParams.set('minPrice', nextMin);
                    else destination.searchParams.delete('minPrice');
                    if (nextMax !== '') destination.searchParams.set('maxPrice', nextMax);
                    else destination.searchParams.delete('maxPrice');
                    const path = `${destination.pathname}${destination.search}${destination.hash}`;
                    window.history.pushState({ path }, '', path);
                },
                onFiltersClear: () => {
                    const destination = new URL(window.location.href);
                    destination.searchParams.set('sort', SORT_OPTIONS.NEWEST);
                    destination.searchParams.delete('categoryId');
                    destination.searchParams.delete('minPrice');
                    destination.searchParams.delete('maxPrice');
                    const path = `${destination.pathname}${destination.search}${destination.hash}`;
                    window.history.pushState({ path }, '', path);
                },
            });
            viewModel.load(1);

            // Sincronización con back/forward del navegador
            const handlePopState = () => {
                const url = new URL(window.location.href);
                const urlSort = url.searchParams.get('sort');
                const validSort = CATALOG_SORT_OPTIONS.some((option) => option.value === urlSort)
                    ? urlSort
                    : SORT_OPTIONS.NEWEST;
                viewModel.setSort(validSort);
                viewModel.setCategory(url.searchParams.get('categoryId') ?? '');
                viewModel.setPriceRange({
                    minPrice: url.searchParams.get('minPrice') ?? '',
                    maxPrice: url.searchParams.get('maxPrice') ?? '',
                });
            };
            window.addEventListener('popstate', handlePopState);

            return () => {
                dispose();
                window.removeEventListener('popstate', handlePopState);
            };
        });
    };

    const placeholderPage = (title) => () =>
        mounter.mount((root) => renderPlaceholderView(root, title));

    return {
        '/': catalogPage,
        '/products': catalogPage,

        '/products/:id': ({ params }) => {
            const viewModel = createProductDetailVm();
            return mounter.mount((root) => {
                const disposeDetail = renderProductDetail(root, viewModel, { onAddToCart: addToCart });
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

        '/checkout': () => {
            const purchase = purchaseVm.confirm();
            if (!purchase) {
                navigate('/cart');
                return cartPage;
            }
            mounter.clear();
            const view = document.createElement('purchase-confirmation-view');
            view.purchase = purchase;
            return view;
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
