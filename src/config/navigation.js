export const NAV_ITEMS = [
    { id: 'dashboard', label: 'Dashboard', href: '/', alsoActiveOn: ['/product'], roles: ['buyer', 'seller', 'admin'] },
    { id: 'administration', icon: 'administration', label: 'Administration', href: '/admin', alsoActiveOn: ['/admin/seller-requests', '/admin/users'], requiresAuth: true, roles: ['admin'] },
    { id: 'notifications', label: 'Notifications', href: '/notifications', requiresAuth: true, badge: 'notifications', roles: ['buyer', 'seller', 'admin'] },
    { id: 'statistics', label: 'Statistics', href: '/statistics', requiresAuth: true, roles: ['seller', 'admin'] },
    { id: 'chat', label: 'Chat', href: '/chat', requiresAuth: true, roles: ['buyer', 'seller', 'admin'] },
    { id: 'seller-products', label: 'My products', href: '/seller/products', alsoActiveOn: ['/seller/products/'], requiresAuth: true, roles: ['seller']},
    { id: 'cart', label: 'My cart', href: '/cart', requiresAuth: false, badge: 'cart', roles: ['buyer', 'seller'] },
    { id: 'history', label: 'Purchase history', href: '/orders', requiresAuth: true, roles: ['buyer'] },
];