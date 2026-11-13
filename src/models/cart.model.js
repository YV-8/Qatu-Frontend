import { readStorage, writeStorage } from '../utils/local-storage.js';

/**
 * Convierte un producto del catálogo en un elemento del carrito.
 * Guarda solo los datos que el carrito necesita.
 */
function toCategoryNames(product) {
  if (Array.isArray(product.categories)) return product.categories;
  return [product.category].flat().filter(Boolean).map((c) => c.name ?? c);
}

function toCartItem(product, quantity = 1) {
  return {
    id: product.id,
    name: product.name,
    categories: toCategoryNames(product),
    price: Number(product.price) || 0,
    stock: product.stock ?? null,
    quantity: Math.max(1, quantity),
    image: product.image ?? product.photo ?? null,          // CAMBIO: acepta "photo"
  };
}

const STORAGE_KEY = 'qatu:cart';

function loadItems() {
  const parsed = readStorage(STORAGE_KEY, []);
  return Array.isArray(parsed) ? parsed.filter((item) => item && item.id != null) : [];
}

export class CartModel {
  #items;

  // Sin items explícitos, el carrito se restaura desde localStorage
  constructor(items = loadItems()) {
    // Inicializa el carrito asegurando que cada elemento pase por la normalización
    this.#items = items.map((item) => toCartItem(item, item.quantity || 1));
  }

  #save() {
    writeStorage(STORAGE_KEY, this.#items);
  }

  get items() {
    // Devuelve una copia de los ítems para evitar la mutación externa directa
    return this.#items.map((item) => ({ ...item }));
  }

  get itemCount() {
    return this.#items.reduce((count, item) => count + item.quantity, 0);
  }

  get total() {
    return this.#items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }

  /**
   * Cambia la cantidad de un producto existente respetando el stock disponible.
   */
  changeQuantity(id, amount) {
    this.#items = this.#items.map((item) => {
      if (item.id !== id) return item;

      const nextQuantity = item.quantity + amount;
      if (nextQuantity <= 0) return item;

      // Validar stock si está definido
      if (item.stock != null && nextQuantity > item.stock) {
        return item;
      }

      return { ...item, quantity: nextQuantity };
    });
    this.#save();
  }

  /**
   * Agrega un producto o incrementa su cantidad si ya existe.
   * Devuelve true si se agregó con éxito, false si no hay stock suficiente.
   */
  addItem(product, quantity = 1) {
    const available = product.stock == null ? Infinity : Number(product.stock);
    const existingIndex = this.#items.findIndex((item) => item.id === product.id);

    const currentQty = existingIndex >= 0 ? this.#items[existingIndex].quantity : 0;
    const nextQuantity = currentQty + quantity;

    if (available <= 0 || nextQuantity > available) {
      return false;
    }

    if (existingIndex >= 0) {
      this.#items[existingIndex] = {
        ...this.#items[existingIndex],
        quantity: nextQuantity,
      };
    } else {
      this.#items.push(toCartItem(product, quantity));
    }

    this.#save();
    return true;
  }

  /**
   * Elimina un producto del carrito por su ID.
   */
  removeItem(id) {
    this.#items = this.#items.filter((item) => item.id !== id);
    this.#save();
  }

  clear() {
    this.#items = [];
    this.#save();
  }

  /**
   * Devuelve un resumen completo del carrito (ítems, conteo y total).
   */
  getSummary() {
    return {
      items: this.items,
      count: this.itemCount,
      total: this.total,
    };
  }
}