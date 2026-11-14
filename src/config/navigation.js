export const NAV_ITEMS = [
    { id: 'dashboard', label: 'Dashboard', href: '/dashboard', alsoActiveOn: ['/products'], roles: ['buyer', 'seller', 'admin'] },
    { id: 'cart', label: 'My cart', href: '/cart', badge: 'cart', roles: ['buyer'] },
    { id: 'history', label: 'Purchase history', href: '/orders', roles: ['buyer'] },
    { id: 'seller-products', label: 'My products', href: '/seller/products', alsoActiveOn: ['/seller/products/'], roles: ['seller'] },
    { id: 'statistics', label: 'Statistics', href: '/statistics', roles: ['seller'] },
    { id: 'seller-requests', label: 'Seller requests', href: '/admin/seller-requests', roles: ['admin'] },
    { id: 'users', label: 'Manage users', href: '/admin/users', roles: ['admin'] },
    { id: 'chat', label: 'Chat', href: '/chat', roles: ['buyer', 'seller', 'admin'] },
    { id: 'notifications', label: 'Notifications', href: '/notifications', badge: 'notifications', roles: ['buyer', 'seller', 'admin'] },
];