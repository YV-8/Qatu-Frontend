import { session } from '../viewmodels/session-store.js';

/**
 * Devuelve la función que usan las pantallas para agregar
 * un producto al carrito.
 * Retorna false si no se pudo agregar
 * (por ejemplo, el usuario no tiene sesión).
 */
const REQUIRE_LOGIN = false;
export function createAddToCart({ cartViewModel, navigate }) {
    return function addToCart(product,quantity =1) {
        // Sin sesión: se manda a iniciar sesión (como en el mockup: "Select pide login")
        // if (!session.user.value) {
        //     navigate('/login');
        //     return false;
        // }
        if (REQUIRE_LOGIN && !session.user.value) {
            navigate('/login');
            return false;
        }
        return cartViewModel.addItem(product, quantity);   // true = se agregó, false = no se pudo
    };
}