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

const CART_KEY_PREFIX = 'qatu:cart:user:';
const GUEST_CART_KEY = 'qatu:cart:guest';

export function getCartStorageKey(userId) {
  const normalized = userId == null ? '' : String(userId).trim();
  return normalized ? `${CART_KEY_PREFIX}${normalized}` : GUEST_CART_KEY;
}

function loadItems(storageKey) {
  const parsed = readStorage(storageKey, []);
  return Array.isArray(parsed) ? parsed.filter((item) => item && item.id != null) : [];
}

export class CartModel {
  #items;
  #storageKey;

  // Sin items explícitos, el carrito se restaura desde localStorage para el usuario activo
  constructor(items = null, { userId = null } = {}) {
    this.#storageKey = getCartStorageKey(userId);
    const source = Array.isArray(items) ? items : loadItems(this.#storageKey);
    // Inicializa el carrito asegurando que cada elemento pase por la normalización
    this.#items = source.map((item) => toCartItem(item, item.quantity || 1));
  }

  #save() {
    writeStorage(this.#storageKey, this.#items);
  }

  /**
   * Cambia el usuario propietario del carrito y carga sus ítems aislados.
   * @param {string|null|undefined} userId Identificador estable del usuario autenticado (o null para invitado).
   * @returns {boolean} true si cambió el carrito activo.
   */
  setUser(userId) {
    const nextKey = getCartStorageKey(userId);
    if (nextKey === this.#storageKey) return false;
    this.#storageKey = nextKey;
    this.#items = loadItems(nextKey).map((item) => toCartItem(item, item.quantity || 1));
    return true;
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
    const targetId = String(id);
    this.#items = this.#items.map((item) => {
      if (String(item.id) !== targetId) return item;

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
    const targetId = String(product.id);
    const existingIndex = this.#items.findIndex((item) => String(item.id) === targetId);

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
    const targetId = String(id);
    this.#items = this.#items.filter((item) => String(item.id) !== targetId);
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