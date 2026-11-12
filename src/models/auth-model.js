function requiredText(value, label) {
    const text = String(value ?? '').trim();
    if (!text) throw new Error(`${label} is required.`);
    return text;
}

export const authModel = {
    login(credentials = {}) {
        const identifier = requiredText(credentials.identifier, 'User or email');
        requiredText(credentials.password, 'Password');
        const name = identifier.includes('@') ? identifier.split('@')[0] : identifier;
        return { id: 'mock-user', name, role: 'buyer' };
    },

    register(credentials = {}) {
        const name = requiredText(credentials.name, 'Name');
        requiredText(credentials.email, 'Email');
        requiredText(credentials.password, 'Password');
        return { id: 'mock-user', name, role: 'buyer' };
    },
};
