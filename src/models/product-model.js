import { SORT_OPTIONS } from './product-sort-options.js';

/**
 * Datos temporales del modelo mientras el catálogo no consume el backend.
 * Cada producto representa la forma que la vista recibe después de resolver
 * relaciones como categorías y calificación.
 */
const demoProducts = [
  {
    id: 'prd_01HBX9',
    name: 'Audífonos inalámbricos',
    description: 'Audífonos Bluetooth con cancelación de ruido.',
    price: 199.99,
    stock: 25,
    rating: 4.8,
    categoryId: 'cat_tech',
    category: [
      { id: 'cat_tech', name: 'Tecnología' },
      { id: 'cat_photo', name: 'Fotografía' },
      { id: 'cat_1', name: 'cOAS1' },
      { id: 'cat_2', name: 'cOSA2' },
      { id: 'cat_3', name: 'cOSEA3' },
    ],
    photo: 'https://sony.scene7.com/is/image/sonyglobalsolutions/Product-Intro-Plate-4-2?$productIntroPlatemobile$&fmt=png-alpha',
  },
  {
    id: 'prd_02',
    name: 'Teclado mecánico RGB',
    description: 'Teclado compacto con switches mecánicos y luces configurables.',
    price: 89.5,
    stock: 12,
    rating: 4.5,
    categoryId: 'cat_tech',
    category: { id: 'cat_tech', name: 'Tecnología' },
  },
  {
    id: 'prd_03',
    name: 'Cámara instantánea',
    description: 'Cámara portátil con impresión instantánea a color.',
    price: 149,
    stock: 0,
    rating: 4.1,
    categoryId: 'cat_photo',
    category: { id: 'cat_photo', name: 'Fotografía' },
  },
  {
    id: 'prd_04',
    name: 'Mochila urbana impermeable',
    description: 'Mochila con compartimento acolchado para laptop.',
    price: 54.9,
    stock: 8,
    rating: 4.7,
    categoryId: 'cat_fashion',
    category: { id: 'cat_fashion', name: 'Moda' },
  },
  {
    id: 'prd_05',
    name: 'Cafetera italiana',
    description: 'Cafetera de aluminio para seis tazas.',
    price: 34.75,
    stock: 18,
    rating: 4.3,
    categoryId: 'cat_home',
    category: { id: 'cat_home', name: 'Hogar' },
  },
  {
    id: 'prd_06',
    name: 'Lámpara LED de escritorio',
    description: 'Iluminación regulable con tres temperaturas de color.',
    price: 42,
    stock: 0,
    rating: 3.9,
    categoryId: 'cat_home',
    category: { id: 'cat_home', name: 'Hogar' },
  },
  {
    id: 'prd_07',
    name: 'Zapatillas deportivas',
    description: 'Calzado liviano para entrenamiento diario.',
    price: 79.99,
    stock: 32,
    rating: 4.9,
    categoryId: 'cat_sports',
    category: { id: 'cat_sports', name: 'Deportes' },
  },
  {
    id: 'prd_08',
    name: 'Botella térmica',
    description: 'Botella de acero inoxidable con capacidad de 750 ml.',
    price: 24.5,
    stock: 4,
    rating: 4.4,
    categoryId: 'cat_sports',
    category: { id: 'cat_sports', name: 'Deportes' },
  },
  {
    id: 'prd_09',
    name: 'El principito — edición ilustrada',
    description: 'Edición de tapa dura con ilustraciones a color.',
    price: 18.25,
    stock: 15,
    rating: 5,
    categoryId: 'cat_books',
    category: { id: 'cat_books', name: 'Libros' },
  },
  {
    id: 'prd_10',
    name: 'Set de plantas aromáticas',
    description: 'Kit para cultivar albahaca, menta y romero.',
    price: 16.9,
    stock: 0,
    rating: 3.7,
    categoryId: 'cat_garden',
    category: { id: 'cat_garden', name: 'Jardinería' },
  },
  {
    id: 'prd_11',
    name: 'Parlante Bluetooth portátil',
    description: 'Parlante resistente al agua con doce horas de batería.',
    price: 67.4,
    stock: 9,
    rating: 4.6,
    categoryId: 'cat_tech',
    category: { id: 'cat_tech', name: 'Tecnología' },
  },
  {
    id: 'prd_12',
    name: 'Juego de mesa estratégico',
    description: 'Juego familiar para dos a cuatro participantes.',
    price: 39.99,
    stock: 6,
    rating: 4.2,
    categoryId: 'cat_games',
    category: { id: 'cat_games', name: 'Juegos' },
  },
  {
    id: 'prd_13',
    name: 'Reloj inteligente',
    description: 'Monitor de actividad, sueño y notificaciones.',
    price: 129.9,
    stock: 11,
    rating: 4,
    categoryId: 'cat_tech',
    category: { id: 'cat_tech', name: 'Tecnología' },
  },
  {
    id: 'prd_14',
    name: 'Silla ergonómica',
    description: 'Silla ajustable con soporte lumbar para oficina.',
    price: 275,
    stock: 3,
    rating: 4.7,
    categoryId: 'cat_home',
    category: { id: 'cat_home', name: 'Hogar' },
  },
].map((product, index) => {
  const photo = product.photo || `https://picsum.photos/seed/${product.id}/640/420`;
  const createdAt = new Date(Date.now() - index * 86400000 * 7);
  return {
    ...product,
    photo,
    images: product.images || [
      photo,
      `https://picsum.photos/seed/${product.id}-detail-1/960/720`,
      `https://picsum.photos/seed/${product.id}-detail-2/960/720`,
    ],
    seller: product.seller || {
      id: `seller_${String((index % 4) + 1).padStart(2, '0')}`,
      name: ['Qatu Tech', 'Casa Andina', 'Mercado Creativo', 'Tienda Central'][index % 4],
    },
    createdAt,
  };
});

/**
 * Modelo de productos usado por el ViewModel.
 *
 * Reemplazar el cuerpo de `list` por `productsService.list(options)` permitirá
 * conectar el backend sin modificar el ViewModel ni los componentes.
 */
export const productModel = {
  /** Devuelve todas las categorías del catálogo, sin depender de la página actual. */
  async listCategories() {
    const categories = new Map();
    for (const product of demoProducts) {
      const productCategories = Array.isArray(product.category)
        ? product.category
        : [product.category];
      for (const category of productCategories) {
        if (!category) continue;
        const value = String(category.id ?? category.slug ?? category.name ?? category);
        const label = String(category.name ?? category.label ?? category);
        categories.set(value, { value, label });
      }
    }
    return [...categories.values()].sort((a, b) => a.label.localeCompare(b.label, 'es'));
  },

  /**
   * Devuelve una página de productos de demostración.
   *
   * @param {{page?: number, limit?: number, sort?: string, q?: string,
   *   category?: string, minPrice?: string|number, maxPrice?: string|number}} options
   *   Opciones de listado.
   * @returns {Promise<{data: Object[], meta: {page: number, limit: number, total: number}}>} Página del catálogo.
   */
  async list({
    page = 1,
    limit = 12,
    sort = SORT_OPTIONS.NEWEST,
    q = '',
    category = '',
    minPrice = '',
    maxPrice = '',
  } = {}) {
    const query = String(q).trim().toLocaleLowerCase('es');
    const categoryValue = String(category);
    const minimum = minPrice === '' ? null : Number(minPrice);
    const maximum = maxPrice === '' ? null : Number(maxPrice);
    const filteredProducts = demoProducts.filter((product) => {
      const searchableText = `${product.name ?? ''} ${product.description ?? ''}`
        .toLocaleLowerCase('es');
      const productCategories = Array.isArray(product.category)
        ? product.category
        : [product.category];
      const belongsToCategory = !categoryValue || productCategories.some((item) => {
        if (typeof item === 'string') return item === categoryValue;
        return String(item?.id ?? item?.slug ?? item?.name ?? '') === categoryValue;
      });
      const price = Number(product.price);
      const belongsToPriceRange = (minimum == null || price >= minimum)
        && (maximum == null || price <= maximum);
      return (!query || searchableText.includes(query))
        && belongsToCategory
        && belongsToPriceRange;
    });

    const sortedProducts = [...filteredProducts];
    if (sort === SORT_OPTIONS.NEWEST) {
      sortedProducts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else if (sort === SORT_OPTIONS.PRICE_ASC) {
      sortedProducts.sort((a, b) => a.price - b.price);
    } else if (sort === SORT_OPTIONS.PRICE_DESC) {
      sortedProducts.sort((a, b) => b.price - a.price);
    } else if (sort === SORT_OPTIONS.RATING) {
      sortedProducts.sort((a, b) => b.rating - a.rating);
    }

    const start = (page - 1) * limit;
    return {
      data: sortedProducts.slice(start, start + limit),
      meta: { page, limit, total: filteredProducts.length },
    };
  },

  /**
   * Busca el producto que alimenta la pantalla de detalle.
   *
   * @param {string} productId Identificador incluido en la ruta.
   * @returns {Promise<Object>} Producto completo.
   * @throws {Error} HTTP 404 cuando el identificador no existe.
   */
  async getById(productId) {
    const product = demoProducts.find(({ id }) => id === productId);
    if (!product) throw new Error('HTTP 404');
    return product;
  },
};
