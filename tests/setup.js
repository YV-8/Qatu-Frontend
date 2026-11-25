import { TextDecoder, TextEncoder } from 'node:util';
import { webcrypto } from 'node:crypto';

process.env.VITE_APP_ENV = 'test';
process.env.VITE_API_BASE_URL = 'http://localhost';
process.env.VITE_SUPABASE_URL = 'http://localhost';
process.env.VITE_SUPABASE_ANON_KEY = 'test-key';
process.env.VITE_SUPABASE_STORAGE_BUCKET = 'test-bucket';

if (typeof globalThis.TextEncoder === 'undefined') {
    globalThis.TextEncoder = TextEncoder;
}
if (typeof globalThis.TextDecoder === 'undefined') {
    globalThis.TextDecoder = TextDecoder;
}
if (!globalThis.crypto?.subtle) {
    Object.defineProperty(globalThis, 'crypto', {
        value: webcrypto,
        configurable: true,
    });
}

if (typeof globalThis.CSSStyleSheet === 'undefined') {
    globalThis.CSSStyleSheet = class {
        replaceSync() {}
    };
} else if (!globalThis.CSSStyleSheet.prototype.replaceSync) {
    globalThis.CSSStyleSheet.prototype.replaceSync = function () {};
}

if (typeof globalThis.TextDecoder === 'undefined') {
    globalThis.TextDecoder = TextDecoder;
}
if (!globalThis.crypto?.subtle) {
    Object.defineProperty(globalThis, 'crypto', {
        value: webcrypto,
        configurable: true,
    });
}

if (typeof globalThis.CSSStyleSheet === 'undefined') {
    globalThis.CSSStyleSheet = class {
        replaceSync() {}
    };
} else if (!globalThis.CSSStyleSheet.prototype.replaceSync) {
    globalThis.CSSStyleSheet.prototype.replaceSync = function () {};
}