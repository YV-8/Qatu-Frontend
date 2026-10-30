import { env } from '../config/env.js';

async function request(path, options = {}) {
    const { headers, ...rest } = options;
    const response = await fetch(`${env.apiBaseUrl}${path}`, {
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