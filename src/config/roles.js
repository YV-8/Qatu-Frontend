export const USER_ROLES = Object.freeze({
    BUYER: 'buyer',
    SELLER: 'seller',
    ADMIN: 'admin',
});

export const ROLE_HOME = Object.freeze({
    [USER_ROLES.BUYER]: '/dashboard',
    [USER_ROLES.SELLER]: '/dashboard',
    [USER_ROLES.ADMIN]: '/dashboard',
});

export const ROLE_LABELS = Object.freeze({
    [USER_ROLES.BUYER]: 'Buyer',
    [USER_ROLES.SELLER]: 'Seller',
    [USER_ROLES.ADMIN]: 'Admin',
});

export const ROUTE_ROLES = Object.freeze({
    '/dashboard': Object.values(USER_ROLES),
    '/cart': [USER_ROLES.BUYER, USER_ROLES.SELLER],
    '/checkout': [USER_ROLES.BUYER],
    '/orders': [USER_ROLES.BUYER],
    '/seller/products': [USER_ROLES.SELLER],
    '/seller/products/new': [USER_ROLES.SELLER],
    '/seller/products/:id/edit': [USER_ROLES.SELLER],
    '/statistics': [USER_ROLES.SELLER],
    '/admin/seller-requests': [USER_ROLES.ADMIN],
    '/admin/seller-requests/:id': [USER_ROLES.ADMIN],
    '/admin/users': [USER_ROLES.ADMIN],
    '/chat': Object.values(USER_ROLES),
    '/notifications': Object.values(USER_ROLES),
});
