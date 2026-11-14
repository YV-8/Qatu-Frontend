export const NAV_ITEMS = [
    { id: 'dashboard', label: 'Dashboard', href: '/', alsoActiveOn: ['/product'], roles: ['buyer', 'seller', 'admin'] },
    { id: 'seller-products', label: 'My products', href: '/seller/products', alsoActiveOn: ['/seller/products/'], requiresAuth: true, roles: ['seller']},
    { id: 'cart', label: 'My cart', href: '/cart', requiresAuth: false, badge: 'cart', roles: ['buyer'] },
    { id: 'chat', label: 'Chat', href: '/chat', requiresAuth: true, roles: ['buyer', 'seller', 'admin'] },
    { id: 'notifications', label: 'Notifications', href: '/notifications', requiresAuth: true, badge: 'notifications', roles: ['buyer', 'seller', 'admin'] },
    { id: 'statistics', label: 'Statistics', href: '/statistics', requiresAuth: true, roles: ['seller'] },
    { id: 'history', label: 'Purchase history', href: '/orders', requiresAuth: true, roles: ['buyer'] },
    { id: 'seller-requests', label: 'Seller requests', href: '/admin/seller-requests', requiresAuth: true, roles: ['admin'] },
    { id: 'users', label: 'Manage users', href: '/admin/users', requiresAuth: true, roles: ['admin'] },
    // Admin workspace (FE-US-20). `id` reuses an existing icon key because the
    // sidebar icon map lives outside this config; locked for non-admin roles.
    { id: 'dashboard', label: 'Admin', href: '/admin', alsoActiveOn: ['/admin'], requiresAuth: true, roles: ['admin'] },
];