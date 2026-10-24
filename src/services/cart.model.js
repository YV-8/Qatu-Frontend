const demoItems = [
  {
    id: 'urban-sneakers',
    name: 'Air Flex Urban Sneakers',
    details: 'Footwear · Black / white · Size 27',
    price: 1299,
    quantity: 1,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=320&q=85',
  },
  {
    id: 'everyday-watch',
    name: 'Everyday Watch',
    details: 'Accessories · Matte black',
    price: 899,
    quantity: 2,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=320&q=85',
  },
  {
    id: 'studio-headphones',
    name: 'Studio Headphones',
    details: 'Audio · Wireless · Gray',
    price: 1590,
    quantity: 1,
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=320&q=85',
  },
];

export class CartModel {
  #items;

  constructor(items = demoItems) {
    this.#items = items.map((item) => ({ ...item }));
  }

  get items() {
    return this.#items.map((item) => ({ ...item }));
  }

  get itemCount() {
    return this.#items.reduce((count, item) => count + item.quantity, 0);
  }

  get total() {
    return this.#items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }

  changeQuantity(id, amount) {
    this.#items = this.#items.map((item) => (
      item.id === id
        ? { ...item, quantity: Math.max(1, item.quantity + amount) }
        : item
    ));
  }

  removeItem(id) {
    this.#items = this.#items.filter((item) => item.id !== id);
  }
}