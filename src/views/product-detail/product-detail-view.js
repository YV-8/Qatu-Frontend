import './product-detail-view.css';
import { createCommentsTemplate } from './templates/comments.js';
import { createProductCommentsVm } from '../../viewmodels/product-comments-vm.js';
import { productCommentsService } from '../../models/product-comments-service.js';
import { createBreadcrumbs } from './templates/breadcrumbs.js';
import { createImageGallery } from './templates/image-gallery.js';
import { createAvailabilityBadge } from './templates/badge.js';
import { createRatingTemplate } from './templates/rating-control.js';
import { createProductRatingVm } from '../../viewmodels/product-rating-vm.js';
import { session } from '../../viewmodels/session-store.js';
import { formatPrice } from '../../utils/format-price.js';
import { DETAIL_STATUS } from '../../viewmodels/product-detail-vm.js';
import './templates/add-to-cart-button.js';
import './templates/quantity-stepper.js';
import { createRelatedProductsVm } from '../../viewmodels/related-products-vm.js';
import { renderRelatedProducts } from './templates/related-products.js';

/** Devuelve nombres de categoría para un valor individual o un arreglo. */
function categoryNamesOf(category) {
  const source = Array.isArray(category) ? category : [category];
  return [...new Set(source.map((item) => {
    if (typeof item === 'string') return item.trim();
    return String(item?.name ?? item?.title ?? '').trim();
  }).filter(Boolean))];
}

/**
 * Pantalla de detalle de producto (FE-US-13).
 *
 * Renderiza migas de pan, galería, información de compra y los estados
 * loading / error; al obtener `notfound` navega a la pantalla 404
 * (la suscripción la arma el orquestador en main.js).
 *
 * @param {HTMLElement} root Contenedor (por ejemplo #app).
 * @param {{state: Observable, load: Function}} vm ViewModel del detalle.
 * @returns {() => void} Función que desuscribe la vista.
 */
export function renderProductDetail(root, vm, { onAddToCart, onSignIn } = {}) {
  const section = document.createElement('article');
  section.className = 'product-detail';
  section.innerHTML = '<div data-content></div>';
  root.replaceChildren(section);

  const content = section.querySelector('[data-content]');
  const relatedVm = createRelatedProductsVm();
  const disposeRelated = renderRelatedProducts(section, relatedVm, { onAddToCart });

  const commentsHost = document.createElement('div');
  section.append(commentsHost);
  let disposeComments = () => { };
  let commentsFor = null;

  function syncComments(state) {
    const productId = state.status === DETAIL_STATUS.READY ? state.product?.id : null;
    if (productId === commentsFor) return;
    disposeComments();
    disposeComments = () => { };
    commentsHost.replaceChildren();
    commentsFor = productId;
    if (productId == null) return;
    const commentsVm = createProductCommentsVm(productId, {
      service: productCommentsService, userObservable: session.user, onSignIn,
    });
    const comments = createCommentsTemplate(commentsVm);
    disposeComments = comments.dispose;
    commentsHost.append(comments.element);
    commentsVm.load();
  }

  let relatedLoadedFor = null;
  let disposeRating = () => { };
  function loadRelatedIfReady(state) {
    if (state.status !== DETAIL_STATUS.READY || !state.product) return;
    if (state.product.id === relatedLoadedFor) return;
    relatedLoadedFor = state.product.id;
    relatedVm.load(state.product);
  }

  /** Estado de carga: esqueleto + mensaje accesible. */
  function renderLoading() {
    const wrap = document.createElement('div');
    wrap.className = 'product-detail__loading';
    const skeleton = document.createElement('div');
    skeleton.className = 'product-detail__skeleton';
    skeleton.setAttribute('aria-hidden', 'true');
    const message = document.createElement('p');
    message.className = 'product-detail__message';
    message.setAttribute('role', 'status');
    message.textContent = 'Cargando producto…';
    wrap.append(skeleton, message);
    return wrap;
  }

  /** Estado de error de red/servidor con reintento. */
  function renderError(detail) {
    const box = document.createElement('div');
    box.className = 'product-detail__state product-detail__state--error';
    box.setAttribute('role', 'alert');
    const title = document.createElement('p');
    title.className = 'product-detail__state-title';
    title.textContent = 'No pudimos cargar el producto';
    const message = document.createElement('p');
    message.className = 'product-detail__state-detail';
    message.textContent = detail;
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'product-detail__retry';
    retry.textContent = 'Reintentar';
    retry.addEventListener('click', () => vm.retry());
    box.append(title, message, retry);
    return box;
  }

  /** Detalle completo: migas + galería + información de compra. */
  function renderReady(product, images, isOwnProduct = false) {
    const categories = categoryNamesOf(product.category);
    const primaryCategory = categories[0] || 'Sin categoría';

    const wrap = document.createElement('div');

    wrap.append(
      createBreadcrumbs([
        { label: 'Inicio', href: '/' },
        { label: primaryCategory, href: '/products' },
        { label: product.name || 'Producto', current: true },
      ])
    );

    const layout = document.createElement('div');
    layout.className = 'product-detail__layout';
    layout.append(createImageGallery(images, product.name));

    const info = document.createElement('div');
    info.className = 'product-detail__info';

    const availability = createAvailabilityBadge(product);
    if (availability) {
      availability.classList.add('badge--detail');
      availability.classList.add('product-detail__availability');
      info.append(availability);
    }

    const title = document.createElement('h1');
    title.className = 'product-detail__title';
    title.textContent = product.name || 'Sin nombre';
    info.append(title);

    const rating = createRatingTemplate(createProductRatingVm(product, {
      canRate: !isOwnProduct,
      userObservable: session.user,
      onSignIn,
    }));
    disposeRating = rating.dispose;
    info.append(rating.element);

    const price = document.createElement('p');
    price.className = 'product-detail__price';
    price.textContent = formatPrice(product.price);
    info.append(price);

    const actions = document.createElement('div');
    actions.className = 'product-detail__actions';

    const soldOut = product.stock != null && Number(product.stock) === 0;
    const blockedOwnProduct = Boolean(isOwnProduct);

    const stepper = document.createElement('qatu-quantity-stepper');
    if (product.stock != null) stepper.setAttribute('max', String(product.stock));

    const addButton = document.createElement('qatu-add-to-cart');
    addButton.disabled = soldOut || blockedOwnProduct;
    if (blockedOwnProduct) addButton.title = 'You cannot buy your own product';
    else if (soldOut) addButton.title = 'Out of stock';

    const hint = document.createElement('p');
    hint.className = 'product-detail__hint text-muted';
    hint.setAttribute('role', 'status');
    if (blockedOwnProduct) {
      hint.textContent = 'This is your own product. You cannot add it to your cart.';
    }

    addButton.addEventListener('add-to-cart', () => {
      if (blockedOwnProduct) {
        hint.textContent = 'This is your own product. You cannot add it to your cart.';
        return;
      }
      const added = onAddToCart?.(product, stepper.value);

      if (added === false) {
        if (product?.stock != null) {
          hint.textContent = 'Not enough stock to add that quantity.';
        }
        return;
      }

      hint.textContent = '';
      addButton.showAdded();
      stepper.value = 1;
    });

    // Sin stock o producto propio del vendedor no se muestra el selector
    if (!soldOut && !blockedOwnProduct) actions.append(stepper);
    actions.append(addButton);
    info.append(actions, hint);

    const categoryList = document.createElement('div');
    categoryList.className = 'product-detail__categories';
    categoryList.setAttribute('aria-label', 'Categorías');
    (categories.length ? categories : ['Sin categoría']).forEach((category) => {
      const chip = document.createElement('span');
      chip.className = 'product-detail__category';
      chip.textContent = category;
      categoryList.append(chip);
    });
    info.append(categoryList);

    const description = document.createElement('p');
    description.className = 'product-detail__description';
    description.textContent = product.description || 'Sin descripción.';
    info.append(description);

    if (product.seller?.name) {
      const seller = document.createElement('p');
      seller.className = 'product-detail__seller';
      seller.textContent = `Vendido por ${product.seller.name}`;
      info.append(seller);
    }

    const back = document.createElement('a');
    back.className = 'product-detail__back';
    back.href = '/';
    back.textContent = '← Volver al catálogo';
    info.append(back);

    layout.append(info);
    wrap.append(layout);
    return wrap;
  }

  /** Pinta el estado actual del viewmodel. */
  function render(state) {
    syncComments(state);
    switch (state.status) {
      case DETAIL_STATUS.LOADING:
        content.replaceChildren(renderLoading());
        break;
      case DETAIL_STATUS.ERROR:
        content.replaceChildren(renderError(state.error));
        break;
      case DETAIL_STATUS.READY:
        content.replaceChildren(renderReady(state.product, state.images, state.isOwnProduct));
        break;
      default:
        // notfound lo maneja el orquestador (navega a la pantalla 404)
        content.replaceChildren(renderLoading());
    }
  }

  render(vm.state.value);
  loadRelatedIfReady(vm.state.value);

  const unsubscribeDetail = vm.state.subscribe((state) => {
    render(state);
    loadRelatedIfReady(state);
  });

  return () => {
    disposeComments();
    unsubscribeDetail();
    disposeRelated();
  };
}
