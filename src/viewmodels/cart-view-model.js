import { Observable } from '../core/observable.js';
import { CartModel } from '../services/cart.model.js';

export function createCartViewModel({ model = new CartModel() } = {}) {
  const state = new Observable({
    items: model.items,
    itemCount: model.itemCount,
    total: model.total,
  });

  function updateState() {
    state.set({
      items: model.items,
      itemCount: model.itemCount,
      total: model.total,
    });
  }

  function handleAction({ action, id }) {
    switch (action) {
      case 'increase':
        model.changeQuantity(id, 1);
        break;
      case 'decrease':
        model.changeQuantity(id, -1);
        break;
      case 'remove':
        model.removeItem(id);
        break;
      default:
        throw new Error(`Unsupported cart action: ${action}`);
    }

    updateState();
  }

  return { state, handleAction };
}
