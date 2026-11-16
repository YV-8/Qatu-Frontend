import { createCatalogVm } from '../viewmodels/catalog-vm.js';
import { getActiveSellerKey } from '../models/product-model.js';
import { session } from '../viewmodels/session-store.js';
import { createProductDetailVm, DETAIL_STATUS } from '../viewmodels/product-detail-vm.js';
import { renderCatalog } from '../views/catalog/catalog-view.js';
import { renderProductDetail } from '../views/product-detail/product-detail-view.js';
import { renderNotFound } from '../views/not-found/not-found-view.js';
import { renderPlaceholderView } from '../views/placeholder/placeholder-view.js';
import '../views/cart/cart-view.js';
import '../views/purchase-confirmation/purchase-confirmation-view.js';
import { createPurchaseConfirmationVm } from '../viewmodels/purchase-confirmation-vm.js';
import { createAddToCart } from './cart-actions.js';
import { CATALOG_SORT_OPTIONS, SORT_OPTIONS } from '../models/product-sort-options.js';
import { createSellerProductsVm } from '../viewmodels/seller-products-vm.js';
import { renderSellerProducts } from '../views/seller-products/seller-products-view.js';
import { createProductEditVm } from '../viewmodels/product-edit-vm.js';
import { renderProductEdit } from '../views/product-edit/product-edit-view.js';
import { createProductCreateVm } from '../viewmodels/product-create-vm.js';
import { renderProductCreate } from '../views/product-create/product-create-view.js';
import { createCartPage } from '../views/cart/cart-view.js';
import { createAuthVm } from '../viewmodels/auth-vm.js';
import { createLoginPage } from '../views/login/login.js';
import { createRegisterPage } from '../views/register/register.js';
import { createAuthCallbackPage } from '../views/auth-callback/auth-callback.js';
import { createAdminDashboardVm } from '../viewmodels/admin-dashboard-vm.js';
import { createAdminSellerRequestsVm } from '../viewmodels/admin-seller-requests-vm.js';
import { createAdminUsersVm } from '../viewmodels/admin-users-vm.js';
import { renderAdminDashboard } from '../views/admin/admin-dashboard-view.js';
import { renderAdminSellerRequests } from '../views/admin/admin-seller-requests-view.js';
import { renderAdminUsers } from '../views/admin/admin-users-view.js';

// Route metadata consumed by the router guard (S1): session + admin role.
const ADMIN_META = Object.freeze({ requiresAuth: true, roles: ['admin'] });
const adminRoute = (handler) => ({ meta: ADMIN_META, handler });

export function createRoutes({ mounter, navigate, cartViewModel }) {
    const cartPage = createCartPage(cartViewModel);
    const authVm = createAuthVm();
    authVm.init();
    const purchaseVm = createPurchaseConfirmationVm({ cartViewModel });
    const addToCart = createAddToCart({ cartViewModel, navigate });

    const catalogPage = ({ query } = {}) => {
        const pageValue = String(query?.page ?? '');
        const parsedPage = /^\d+$/.test(pageValue) ? Number(pageValue) : 1;
        const page = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
        const requestedSort = query?.sort;
        const q = query?.q?.trim() ?? '';
        const category = query?.categoryId ?? '';
        const minPrice = query?.minPrice ?? '';
        const maxPrice = query?.maxPrice ?? '';
        const author = query?.author ?? '';
        const sort = CATALOG_SORT_OPTIONS.some((option) => option.value === requestedSort)
            ? requestedSort
            : SORT_OPTIONS.NEWEST;

        const updateCatalogUrl = (changes, { replace = false, resetPage = true } = {}) => {
            const destination = new URL(window.location.href);
            if (resetPage) destination.searchParams.set('page', '1');
            for (const [name, value] of Object.entries(changes)) {
                if (value !== '') destination.searchParams.set(name, String(value));
                else destination.searchParams.delete(name);
            }
            const path = `${destination.pathname}${destination.search}${destination.hash}`;
            const method = replace ? 'replaceState' : 'pushState';
            window.history[method]({ path }, '', path);
        };

        const viewModel = createCatalogVm({
            sort,
            q,
            category,
            minPrice,
            maxPrice,
            author,
        });
        const initialFilters = viewModel.state.value.filters;
        updateCatalogUrl({
            page,
            sort,
            q: initialFilters.q,
            categoryId: initialFilters.category,
            minPrice: initialFilters.minPrice,
            maxPrice: initialFilters.maxPrice,
            author: initialFilters.author,
        }, { replace: true, resetPage: false });

        return mounter.mount((root) => {
            const dispose = renderCatalog(root, viewModel, {
                onAddToCart: addToCart,
                onSearchChange: (nextQuery) => updateCatalogUrl({ q: nextQuery }),
                onSortChange: (nextSort) => updateCatalogUrl({ sort: nextSort }),
                onCategoryChange: (categoryId) => updateCatalogUrl({ categoryId }),
                onPriceChange: ({ minPrice: nextMin, maxPrice: nextMax }) =>
                    updateCatalogUrl({ minPrice: nextMin, maxPrice: nextMax }),
                onAuthorChange: (nextAuthor) => updateCatalogUrl({ author: nextAuthor }),
                onPageChange: (nextPage) =>
                    updateCatalogUrl({ page: nextPage }, { resetPage: false }),
                onFiltersClear: () => {
                    updateCatalogUrl({
                        sort: SORT_OPTIONS.NEWEST,
                        q: '',
                        categoryId: '',
                        minPrice: '',
                        maxPrice: '',
                        author: '',
                    });
                },
            });
            let lastSellerKey = getActiveSellerKey();
            const unsubscribeSession = session.user.subscribe(() => {
                const nextSellerKey = getActiveSellerKey();
                if (nextSellerKey === lastSellerKey) return;
                lastSellerKey = nextSellerKey;
                viewModel.load(1);
            });
            viewModel.load(page);

            return () => {
                unsubscribeSession();
                dispose();
            };
        });
    };

    const placeholderPage = (title) => () =>
        mounter.mount((root) => renderPlaceholderView(root, title));

    return {
        '/': catalogPage,
        '/products': catalogPage,
        '/dashboard': catalogPage,
        '/admin/seller-requests': placeholderPage('Seller requests'),
        '/admin/users': placeholderPage('Manage users'),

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

        '/seller/products': () => {
            const viewModel = createSellerProductsVm();
            return mounter.mount((root) => {
                const dispose = renderSellerProducts(root, viewModel);
                let loadedForSeller = null;
                const syncSellerProducts = () => {
                    const user = session.user.value;
                    if (!user) return;
                    if (user.role !== 'seller') {
                        navigate('/');
                        return;
                    }
                    const key = user.sellerId ?? user.id ?? user.externalId ?? 'seller';
                    if (key === loadedForSeller) return;
                    loadedForSeller = key;
                    viewModel.load();
                };
                const unsubscribeSession = session.user.subscribe(syncSellerProducts);
                syncSellerProducts();
                return () => {
                    unsubscribeSession();
                    dispose();
                };
            });
        },

        '/seller/products/new': () => {
            const viewModel = createProductCreateVm();
            return mounter.mount((root) => renderProductCreate(root, viewModel, {
                onDone: () => navigate('/seller/products'),
            }));
        },
        '/seller/products/:id/edit': ({ params }) => {
            const viewModel = createProductEditVm();
            return mounter.mount((root) => {
                const disposeView = renderProductEdit(root, viewModel, {
                    onDone: () => navigate('/seller/products'),
                });
                viewModel.load(params.id);
                return disposeView;
            });
        },

        // Admin workspace (FE-US-20). Guarded by ADMIN_META: no session ->
        // /login, non-admin -> home.
        '/admin': adminRoute(() => {
            const viewModel = createAdminDashboardVm();
            return mounter.mount((root) => {
                const dispose = renderAdminDashboard(root, viewModel);
                viewModel.load();
                return dispose;
            });
        }),

        '/admin/seller-requests': adminRoute(() => {
            const viewModel = createAdminSellerRequestsVm();
            return mounter.mount((root) => {
                const dispose = renderAdminSellerRequests(root, viewModel);
                viewModel.load();
                return dispose;
            });
        }),

        '/admin/users': adminRoute(() => {
            const viewModel = createAdminUsersVm();
            return mounter.mount((root) => {
                const dispose = renderAdminUsers(root, viewModel);
                viewModel.load();
                return dispose;
            });
        }),

        // NO TIENEN PANTALLA PROPIA, SE MUESTRA UN PLACEHOLDER
        '/chat': placeholderPage('Chat'),
        '/notifications': placeholderPage('Notifications'),
        '/statistics': placeholderPage('Statistics'),
        '/orders': placeholderPage('Purchase history'),
        '/auth/callback': () => {
            mounter.clear();
            return createAuthCallbackPage(authVm, navigate);
        },
        '/login': () => {
            mounter.clear();
            return createLoginPage(authVm, navigate);
        },
        '/signup': () => {
            mounter.clear();
            return createRegisterPage(authVm, navigate);
        },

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
