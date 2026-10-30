import { env } from '../config/env.js';

function buildUrl(path) {
    const base = (env.apiBaseUrl || '').replace(/\/+$/, '');
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    if (base.endsWith('/api/v1') && cleanPath.startsWith('/api/v1/')) {
        return `${base}${cleanPath.slice('/api/v1'.length)}`;
    }
    return `${base}${cleanPath}`;
}

async function request(path, options = {}) {
    const { headers, ...rest } = options;
    const url = buildUrl(path);
    const response = await fetch(url, {
        headers: { 'Content-Type': 'application/json', ...headers },
        ...rest,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.status === 204 ? null : response.json();
}

export const http = {
    get: (path) => request(path),
    post: (path, body) => request(path, { method: 'POST', body: JSON.stringify(body) }),
};