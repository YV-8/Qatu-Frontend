import { Observable } from '../core/observable.js';

const FIRST_PURCHASE_NUMBER = 1042;

export function createPurchaseConfirmationVm({ cartViewModel }) {
  let nextNumber = FIRST_PURCHASE_NUMBER;
  const state = new Observable({ purchase: null });

  function confirm() {
    const summary = cartViewModel.checkout();
    if (!summary) return null;

    const purchase = {
      number: nextNumber++,
      total: summary.total,
      itemCount: summary.itemCount,
      sellersNotified: true,
    };
    state.set({ purchase });
    return purchase;
  }

  function reset() {
    state.set({ purchase: null });
  }

  return { state, confirm, reset };
}
