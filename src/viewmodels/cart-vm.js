import { Observable } from '../core/observable.js';
import { CartModel } from '../models/cart.model.js';
import { session } from './session-store.js';

function resolveCartUserId(user) {
  return user?.externalId ?? user?.id ?? null;
}

export function createCartViewModel({
  userObservable = session.user,
  model = new CartModel(null, { userId: resolveCartUserId(userObservable?.value) }),
} = {}) {
  const snapshot = () => ({
    items: model.items,
    itemCount: model.itemCount,
    total: model.total,
  });

  const state = new Observable(snapshot());
  const count = new Observable(model.itemCount);

  function updateState() {
    state.set(snapshot());
    count.set(model.itemCount);
  }

  const unsubscribeUser = userObservable?.subscribe?.((user) => {
    if (model.setUser?.(resolveCartUserId(user))) {
      updateState();
    }
  }) ?? (() => {});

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

  function addItem(product, quantity = 1) {
    const safeQuantity = Math.max(1, Math.floor(Number(quantity)) || 1);
    const added = model.addItem(product, safeQuantity);
    if (added) updateState();
    return added;
  }

  function checkout() {
    if (model.itemCount === 0) return null;
    const summary = { itemCount: model.itemCount, total: model.total };
    model.clear();
    updateState();
    return summary;
  }

  return { state, count, handleAction, addItem, checkout, dispose: unsubscribeUser };
}
