import { USER_ROLES } from '../config/roles.js';

export const DEMO_ACCOUNTS = Object.freeze([
    Object.freeze({
        id: 1,
        name: 'Comprador Qatu',
        identifier: 'comprador@qatu.demo',
        password: 'comprador123',
        role: USER_ROLES.BUYER,
    }),
    Object.freeze({
        id: 2,
        name: 'Vendedor Qatu',
        identifier: 'vendedor@qatu.demo',
        password: 'vendedor123',
        role: USER_ROLES.SELLER,
    }),
    Object.freeze({
        id: 3,
        name: 'Administrador Qatu',
        identifier: 'admin@qatu.demo',
        password: 'admin123',
        role: USER_ROLES.ADMIN,
    }),
]);

function requiredText(value, label) {
    const text = String(value ?? '').trim();
    if (!text) throw new Error(`${label} is required.`);
    return text;
}

export const authModel = {
    login(credentials = {}) {
        const identifier = requiredText(credentials.identifier, 'User or email');
        const password = requiredText(credentials.password, 'Password');
        const account = DEMO_ACCOUNTS.find((demoAccount) =>
            demoAccount.identifier === identifier.toLowerCase()
            && demoAccount.password === password);
        if (!account) throw new Error('Invalid email or password.');

        return {
            id: account.id,
            name: account.name,
            role: account.role,
        };
    },

    register(credentials = {}) {
        const name = requiredText(credentials.name, 'Name');
        requiredText(credentials.email, 'Email');
        requiredText(credentials.password, 'Password');
        return { id: 1, name, role: USER_ROLES.BUYER };
    },
};
