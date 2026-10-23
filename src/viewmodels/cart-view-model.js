export class CartViewModel {
  constructor(model, view) {
    this.model = model;
    this.view = view;
  }

  start() {
    this.view.addEventListener('cart-action', (event) => {
      const { action, id } = event.detail;

      if (action === 'increase') this.model.changeQuantity(id, 1);
      if (action === 'decrease') this.model.changeQuantity(id, -1);
      if (action === 'remove') this.model.removeItem(id);

      this.render();
    });

    this.render();
  }

  render() {
    this.view.cart = {
      items: this.model.items,
      itemCount: this.model.itemCount,
      total: this.model.total,
    };
  }
}