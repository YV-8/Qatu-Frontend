/**
 * Estados que puede tener un producto administrado por el vendedor.
 * Se mantienen en el Model porque forman parte del dominio, no de la interfaz.
 */
export const SELLER_PRODUCT_STATUS = Object.freeze({
  PUBLISHED: 'published',
  ARCHIVED: 'archived',
  WITHDRAW: 'withdraw',
});

const productPhoto = (background, accent, label) =>
  `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420" role="img" aria-label="${label}">
      <rect width="640" height="420" fill="${background}"/>
      <circle cx="510" cy="80" r="125" fill="${accent}" opacity=".24"/>
      <path d="M90 330c80-160 150-160 230 0s150 160 230 0" fill="none" stroke="${accent}" stroke-width="38" opacity=".55"/>
      <rect x="205" y="92" width="230" height="238" rx="32" fill="${accent}" opacity=".88"/>
      <path d="M255 118c0-66 130-66 130 0" fill="none" stroke="#fff" stroke-width="18" opacity=".72"/>
    </svg>
  `)}`;

// Mock temporal. Cuando exista el endpoint, solamente este Model deberá cambiar.
let mockProducts = [
  {
    id: 'PRD-1048',
    name: 'Bolso tejido Amanecer',
    category: 'Textiles',
    price: 185,
    stock: 8,
    status: SELLER_PRODUCT_STATUS.PUBLISHED,
    updatedAt: '2026-10-28T14:30:00-04:00',
    photo: productPhoto('#ead9bd', '#a96559', 'Bolso tejido Amanecer'),
  },
  {
    id: 'PRD-1039',
    name: 'Taza de cerámica Kantu',
    category: 'Cerámica',
    price: 72,
    stock: 14,
    status: SELLER_PRODUCT_STATUS.PUBLISHED,
    updatedAt: '2026-10-24T09:10:00-04:00',
    photo: productPhoto('#dce8dc', '#3f7654', 'Taza de cerámica Kantu'),
  },
  {
    id: 'PRD-1027',
    name: 'Camino de mesa Andino',
    category: 'Decoración',
    price: 135,
    stock: 0,
    status: SELLER_PRODUCT_STATUS.WITHDRAW,
    updatedAt: '2026-10-18T16:45:00-04:00',
    photo: productPhoto('#f1dfd8', '#b74432', 'Camino de mesa Andino'),
  },
  {
    id: 'PRD-1012',
    name: 'Cuaderno artesanal Puka',
    category: 'Papelería',
    price: 48,
    stock: 3,
    status: SELLER_PRODUCT_STATUS.ARCHIVED,
    updatedAt: '2026-09-30T11:20:00-04:00',
    photo: productPhoto('#d9e6e9', '#367d91', 'Cuaderno artesanal Puka'),
  },
  {
    id: 'PRD-1005',
    name: 'Aretes de plata Inti',
    category: 'Joyería',
    price: 210,
    stock: 5,
    status: SELLER_PRODUCT_STATUS.PUBLISHED,
    updatedAt: '2026-09-22T08:15:00-04:00',
    photo: productPhoto('#eee1c8', '#d9a52e', 'Aretes de plata Inti'),
  },
];

const cloneProduct = (product) => ({ ...product });

export const sellerProductsModel = {
  /** @returns {Promise<Object[]>} Productos del vendedor, sin filtrar por estado. */
  async list() {
    return mockProducts.map(cloneProduct);
  },

  /**
   * Elimina un producto del mock local.
   * @param {string} productId Identificador del producto.
   * @returns {Promise<boolean>} `true` cuando el producto existía.
   */
  async remove(productId) {
    const previousLength = mockProducts.length;
    mockProducts = mockProducts.filter((product) => product.id !== String(productId));
    return mockProducts.length < previousLength;
  },
};
