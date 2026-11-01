export const NAV_ITEMS = [
    { id: 'dashboard', label: 'Dashboard', href: '/', alsoActiveOn: ['/product'] },
    { id: 'seller-products', label: 'Mis productos', href: '/seller/products', alsoActiveOn: ['/seller/products/'], requiresAuth: true, roles: ['seller']},
    { id: 'cart', label: 'My cart', href: '/cart', requiresAuth: false, badge: 'cart' },
    { id: 'chat', label: 'Chat', href: '/chat', requiresAuth: true },
    { id: 'notifications', label: 'Notifications', href: '/notifications', requiresAuth: true, badge: 'notifications' },
    { id: 'statistics', label: 'Statistics', href: '/statistics', requiresAuth: true },
    { id: 'history', label: 'Purchase history', href: '/orders', requiresAuth: true },
];