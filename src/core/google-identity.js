import { env } from '../config/env.js';

export const authSocialSheet = new CSSStyleSheet();
authSocialSheet.replaceSync(`
.auth__divider {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin: var(--space-5) 0 var(--space-4);
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}
.auth__divider::before,
.auth__divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--color-border);
}
.auth__google-slot {
  display: flex;
  justify-content: center;
  width: 100%;
}
.auth__google {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
  width: 100%;
  padding: 0.55rem 1rem;
  background: var(--color-primary);
  border: 0;
  border-radius: var(--radius-full);
  color: var(--color-text-inverse);
  font-weight: var(--weight-semibold);
  box-shadow: var(--shadow-sm);
  cursor: pointer;
}
.auth__google:hover:not(:disabled) {
  background: var(--color-primary-hover);
  box-shadow: var(--shadow-md);
}
.auth__google:disabled {
  background: var(--color-disabled-bg);
  color: var(--color-disabled-text);
  box-shadow: none;
}
.auth__google-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  flex: none;
  background: #fff;
  border-radius: 50%;
}
.auth__google-icon svg {
  width: 18px;
  height: 18px;
}
`);

const GOOGLE_ICON_SVG = `
<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
</svg>`;

async function createNoncePair() {
    const rawNonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));
    const encoded = new TextEncoder().encode(rawNonce);
    const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
    const hashedNonce = Array.from(new Uint8Array(hashBuffer))
        .map((byte) => byte.toString(16).padStart(2, '0'))
        .join('');
    return { rawNonce, hashedNonce };
}

function waitForGoogleIdentity(timeoutMs = 5000) {
    if (window.google?.accounts?.id) {
        return Promise.resolve(window.google.accounts.id);
    }

    return new Promise((resolve, reject) => {
        const startedAt = Date.now();
        const timer = window.setInterval(() => {
            if (window.google?.accounts?.id) {
                window.clearInterval(timer);
                resolve(window.google.accounts.id);
            } else if (Date.now() - startedAt >= timeoutMs) {
                window.clearInterval(timer);
                reject(new Error('Google Identity script did not load.'));
            }
        }, 100);
    });
}

let initializedClientId = null;
let initializedGoogleApi = null;
let activeRawNonce = '';
let activeCredentialHandler = null;

/**
 * Resets cached GIS initialization state (used by unit tests).
 */
export function resetGoogleIdentityState() {
    initializedClientId = null;
    initializedGoogleApi = null;
    activeRawNonce = '';
    activeCredentialHandler = null;
}

/**
 * Renders the official Google Identity button inside `container` and invokes
 * `onCredential({ token, nonce })` when the user completes the popup flow.
 */
export async function mountGoogleSignInButton(container, onCredential) {
    const clientId = String(env.googleClientId ?? '').trim();
    if (!clientId) return false;

    const googleId = await waitForGoogleIdentity();
    activeCredentialHandler = onCredential;

    if (initializedGoogleApi !== googleId || initializedClientId !== clientId) {
        const { rawNonce, hashedNonce } = await createNoncePair();
        activeRawNonce = rawNonce;
        googleId.initialize({
            client_id: clientId,
            nonce: hashedNonce,
            callback: (response) => {
                if (response?.credential && activeCredentialHandler) {
                    activeCredentialHandler({
                        token: response.credential,
                        nonce: activeRawNonce,
                    });
                }
            },
        });
        initializedGoogleApi = googleId;
        initializedClientId = clientId;
    }

    container.replaceChildren();
    googleId.renderButton(container, {
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        text: 'continue_with',
        width: 320,
    });
    return true;
}

/**
 * Creates the divider and Google slot (with OAuth fallback button) for an auth card.
 */
export function createGoogleAuthSection(host) {
    const divider = document.createElement('p');
    divider.className = 'auth__divider';
    divider.textContent = 'or';

    const slotWrap = document.createElement('div');
    slotWrap.className = 'auth__google-slot';

    const slot = document.createElement('slot');
    slot.name = 'google';

    const fallbackButton = document.createElement('button');
    fallbackButton.type = 'button';
    fallbackButton.className = 'auth__google';

    const icon = document.createElement('span');
    icon.className = 'auth__google-icon';
    icon.innerHTML = GOOGLE_ICON_SVG;

    const label = document.createElement('span');
    label.textContent = 'Continue with Google';

    fallbackButton.append(icon, label);
    fallbackButton.addEventListener('click', () =>
        host.dispatchEvent(new CustomEvent('google-submit')));

    slot.append(fallbackButton);
    slotWrap.append(slot);

    return {
        elements: [divider, slotWrap],
        setBusy: (busy) => {
            fallbackButton.disabled = busy;
        },
    };
}

/**
 * Wires either Google Identity Services (`signInWithIdToken`) or the OAuth redirect fallback.
 */
export function bindGoogleAuth({ view, authVm, onSuccess }) {
    view.addEventListener('google-submit', async () => {
        const request = authVm.signInWithGoogle();
        view.setAuthState(authVm.state.value);
        await request;
        view.setAuthState(authVm.state.value);
    });

    if (!String(env.googleClientId ?? '').trim()) return;

    const lightContainer = document.createElement('div');
    lightContainer.slot = 'google';
    lightContainer.style.display = 'flex';
    lightContainer.style.justifyContent = 'center';
    lightContainer.style.width = '100%';
    view.append(lightContainer);

    mountGoogleSignInButton(lightContainer, async ({ token, nonce }) => {
        const request = authVm.signInWithGoogleToken(token, nonce);
        view.setAuthState(authVm.state.value);
        const succeeded = await request;
        view.setAuthState(authVm.state.value);
        if (succeeded) onSuccess();
    }).catch((err) => {
        lightContainer.remove();
        console.warn('[google-identity] Falling back to Supabase OAuth button:', err?.message || err);
    });
}
