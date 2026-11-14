import { env } from '../config/env.js';
import { validateImageFile } from './image-file-model.js';

const STORAGE_OBJECT_PATH = '/storage/v1/object';
const PUBLIC_OBJECT_PATH = `${STORAGE_OBJECT_PATH}/public`;
let getAccessToken = () => null;

// Integration boundary for the login owner. This model consumes a token but
// does not create, persist, refresh, or clear authentication sessions.
export function setImageStorageAccessTokenProvider(provider) {
  getAccessToken = typeof provider === 'function' ? provider : () => null;
}

function authenticatedIdentity() {
  const token = getAccessToken();
  if (!token) {
    throw new Error('Sign in with Supabase before uploading product images.');
  }
  try {
    const encodedPayload = token.split('.')[1];
    const base64 = encodedPayload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const payload = JSON.parse(atob(padded));
    if (!payload.sub) throw new Error();
    return { token, userId: String(payload.sub) };
  } catch {
    throw new Error('The Supabase session is invalid. Sign in again before uploading.');
  }
}

function encodePath(path) {
  return path.split('/').map(encodeURIComponent).join('/');
}

function extensionFor(file) {
  return {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  }[file.type];
}

function uniqueName(prefix, file) {
  const timestamp = new Date().toISOString().replace(/[-:.TZ]/g, '');
  const id = globalThis.crypto?.randomUUID?.()
    ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${timestamp}-${id}.${extensionFor(file)}`;
}

function productPath(file, userId) {
  const date = new Date();
  const year = String(date.getUTCFullYear());
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `products/${userId}/${year}/${month}/${uniqueName('product', file)}`;
}

function avatarPath(file, userId) {
  return `avatars/${userId}/${uniqueName('avatar', file)}`;
}

async function responseError(response) {
  try {
    const body = await response.json();
    return body?.message ?? body?.error ?? `Storage request failed (${response.status}).`;
  } catch {
    return `Storage request failed (${response.status}).`;
  }
}

async function upload(file, path, token) {
  const validationError = validateImageFile(file);
  if (validationError) throw new Error(validationError);

  const bucket = encodeURIComponent(env.supabaseStorageBucket);
  const response = await fetch(
    `${env.supabaseUrl}${STORAGE_OBJECT_PATH}/${bucket}/${encodePath(path)}`,
    {
      method: 'POST',
      headers: {
        apikey: env.supabaseAnonKey,
        Authorization: `Bearer ${token}`,
        'Content-Type': file.type,
        'Cache-Control': '3600',
        'x-upsert': 'false',
      },
      body: file,
    },
  );
  if (!response.ok) throw new Error(await responseError(response));
  return `${env.supabaseUrl}${PUBLIC_OBJECT_PATH}/${bucket}/${encodePath(path)}`;
}

function managedPathFromUrl(value) {
  try {
    const url = new URL(value);
    const projectUrl = new URL(env.supabaseUrl);
    const bucket = encodeURIComponent(env.supabaseStorageBucket);
    const prefix = `${PUBLIC_OBJECT_PATH}/${bucket}/`;
    if (url.origin !== projectUrl.origin || !url.pathname.startsWith(prefix)) return null;
    return url.pathname.slice(prefix.length).split('/').map(decodeURIComponent).join('/');
  } catch {
    return null;
  }
}

export const imageStorageModel = {
  async uploadProductImages(files, { onProgress } = {}) {
    const identity = authenticatedIdentity();
    const urls = [];
    try {
      for (let index = 0; index < files.length; index += 1) {
        onProgress?.({ current: index + 1, total: files.length });
        urls.push(await upload(
          files[index],
          productPath(files[index], identity.userId),
          identity.token,
        ));
      }
      return urls;
    } catch (error) {
      // Avoid leaving the first files orphaned when a later upload fails.
      if (urls.length) {
        try {
          await imageStorageModel.removeImages(urls);
        } catch {
          // Preserve the original upload error; cleanup can be retried manually.
        }
      }
      throw error;
    }
  },

  uploadAvatar(file) {
    const identity = authenticatedIdentity();
    return upload(file, avatarPath(file, identity.userId), identity.token);
  },

  isManagedImageUrl(url) {
    return Boolean(managedPathFromUrl(url));
  },

  async removeImages(urls) {
    const paths = [...new Set(urls.map(managedPathFromUrl).filter(Boolean))];
    if (!paths.length) return;
    const identity = authenticatedIdentity();
    const response = await fetch(
      `${env.supabaseUrl}${STORAGE_OBJECT_PATH}/${encodeURIComponent(env.supabaseStorageBucket)}`,
      {
        method: 'DELETE',
        headers: {
          apikey: env.supabaseAnonKey,
          Authorization: `Bearer ${identity.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prefixes: paths }),
      },
    );
    if (!response.ok) throw new Error(await responseError(response));
  },
};
