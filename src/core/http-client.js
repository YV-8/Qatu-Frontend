import axios from 'axios';
import { env } from '../config/env.js';

const client = axios.create({
    baseURL: env.apiBaseUrl,
    headers: { 'Content-Type': 'application/json' },
    timeout: 10000,
});

// El token lo entrega quien maneje la sesión (Supabase), así http-client no depende de él
let getToken = () => null;
export function setAuthTokenProvider(fn) {
    getToken = fn;
}

// Request: agrega el JWT si existe
client.interceptors.request.use((config) => {
    const token = getToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// Response-> manage errors for viewmodels to receive always the same format
client.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response?.status ?? 0;
        const data = error.response?.data;
        const err = new Error(data?.message ?? data?.Message ?? `HTTP ${status}`);
        err.status = status;
        err.code = data?.code ?? data?.Code ?? null; // ej. QUERY_TOO_SHORT
        err.data = data;
        err.canceled = axios.isCancel(error);
        return Promise.reject(err);
    }
);

const unwrap = (promise) =>
    promise.then((res) => (res.status === 204 ? null : res.data));

export const http = {
    get: (path, config) => unwrap(client.get(path, config)),
    post: (path, body, config) => unwrap(client.post(path, body, config)),
    put: (path, body, config) => unwrap(client.put(path, body, config)),
    patch: (path, body, config) => unwrap(client.patch(path, body, config)),
    delete: (path, config) => unwrap(client.delete(path, config)),
};