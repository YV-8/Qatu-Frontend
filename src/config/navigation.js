export const NAV_ITEMS = [
    { id: 'dashboard', label: 'Dashboard', href: '/', alsoActiveOn: ['/product'] },
    { id: 'seller-products', label: 'My products', href: '/seller/products', alsoActiveOn: ['/seller/products/'], requiresAuth: true, roles: ['seller']},
    { id: 'cart', label: 'My cart', href: '/cart', requiresAuth: false, badge: 'cart' },
    { id: 'chat', label: 'Chat', href: '/chat', requiresAuth: true },
    { id: 'notifications', label: 'Notifications', href: '/notifications', requiresAuth: true, badge: 'notifications' },
    { id: 'statistics', label: 'Statistics', href: '/statistics', requiresAuth: true },
    { id: 'history', label: 'Purchase history', href: '/orders', requiresAuth: true },
    // Admin workspace (FE-US-20). `id` reuses an existing icon key because the
    // sidebar icon map lives outside this config; locked for non-admin roles.
    { id: 'dashboard', label: 'Admin', href: '/admin', alsoActiveOn: ['/admin'], requiresAuth: true, roles: ['admin'] },
];