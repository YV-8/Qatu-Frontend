import { session } from '../viewmodels/session-store.js';
import { productModel } from '../models/product-model.js';
import { showToast } from '../core/toast.js';
import { rememberPage } from '../core/return-to.js';

/**
 * Devuelve la función que usan las pantallas para agregar
 * un producto al carrito.
 * Retorna false si no se pudo agregar
 * (por ejemplo, el usuario no tiene sesión o el producto es del propio vendedor).
 */
export function createAddToCart({ cartViewModel, navigate }) {
    return function addToCart(product, quantity = 1) {
        if (!session.user.value) {
            if (typeof window !== 'undefined') {
                rememberPage(`${window.location.pathname}${window.location.search}`);
            }
            showToast('You must sign in or create an account to add products to your cart.', {
                tone: 'warning',
                duration: 4000,
            });
            navigate('/login');
            return false;
        }
        if (product?.isOwnProduct || productModel.isOwnProductSync(product?.id)) {
            showToast('You cannot add your own product to your cart.', {
                tone: 'warning',
                duration: 3500,
            });
            return false;
        }
        return cartViewModel.addItem(product, quantity);   // true = se agregó, false = no se pudo
    };
}