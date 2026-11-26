import { Observable } from '../core/observable.js';
import { orderModel } from '../models/order-model.js';

export function createPurchaseConfirmationVm({
  cartViewModel,
  model = orderModel,
}) {
  const state = new Observable({
    purchase: null,
    submitting: false,
    error: null,
  });
  let activeRequest = null;
  let requestVersion = 0;

  async function confirm() {
    if (activeRequest) return activeRequest;

    const cartItems = cartViewModel.state?.value?.items ?? [];
    if (!cartItems.length) return null;

    state.set({ purchase: null, submitting: true, error: null });
    const idempotencyKey = model.createIdempotencyKey?.()
      ?? orderModel.createIdempotencyKey();
    const version = ++requestVersion;

    activeRequest = (async () => {
      try {
        const order = await model.create(
          cartItems.map((item) => ({
            productId: item.id,
            quantity: item.quantity,
          })),
          { idempotencyKey },
        );

        if (version !== requestVersion) return null;
        cartViewModel.checkout();
        const purchase = {
          number: order.orderId,
          orderId: order.orderId,
          status: order.status,
          total: order.totalAmount,
          currency: order.currency,
          items: order.items,
          createdAt: order.createdAt,
          itemCount: order.items.reduce((count, item) => count + item.quantity, 0),
          sellersNotified: order.status === 'paid',
        };
        state.set({ purchase, submitting: false, error: null });
        return purchase;
      } catch (error) {
        if (version !== requestVersion) return null;
        state.set({
          purchase: null,
          submitting: false,
          error: error instanceof Error ? error.message : 'Unable to create the order.',
        });
        return null;
      } finally {
        if (version === requestVersion) activeRequest = null;
      }
    })();

    return activeRequest;
  }

  function reset() {
    requestVersion += 1;
    activeRequest = null;
    state.set({ purchase: null, submitting: false, error: null });
  }

  return { state, confirm, reset };
}
