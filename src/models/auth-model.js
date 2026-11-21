import { supabase } from '../core/supabase-client.js';
import { http } from '../core/http-client.js';
import { setSession, clearSession, clearLegacySession, getAuthToken, getUser } from '../viewmodels/session-store.js';
import { clearRememberedPage } from '../core/return-to.js';
import { USER_ROLES } from '../config/roles.js';

const OAUTH_ERRORS = Object.freeze({
    access_denied: 'You cancelled the Google sign-in.',
});

function requiredText(value, label) {
    const text = String(value ?? '').trim();
    if (!text) throw new Error(`${label} is required.`);
    return text;
}

function validEmail(value) {
    const email = requiredText(value, 'Email');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error('Please enter a valid email address.');
    }
    return email;
}

function normalizeRole(role) {
    const normalized = String(role ?? '').trim().toLowerCase();
    return Object.values(USER_ROLES).includes(normalized) ? normalized : USER_ROLES.BUYER;
}

function cleanName(candidate, email) {
    const text = String(candidate ?? '').trim();
    if (!text) return '';
    if (text.includes('@')) return text.split('@')[0].trim();
    return text;
}

function isEmailDerivedName(candidate, email) {
    const text = String(candidate ?? '').trim();
    if (!text || text.includes('@')) return true;
    const prefix = String(email ?? '').split('@')[0]?.trim().toLowerCase();
    return Boolean(prefix) && text.toLowerCase() === prefix;
}

function mapSupabaseUser(user) {
    const meta = user.user_metadata ?? {};
    const rawMetaName = meta.full_name ?? meta.name ?? '';
    const cleanedMetaName = cleanName(rawMetaName, user.email);
    return {
        id: user.id,
        externalId: user.id,
        name: cleanedMetaName || 'User',
        hasExplicitName: Boolean(cleanedMetaName && !isEmailDerivedName(cleanedMetaName, user.email)),
        email: user.email ?? '',
        avatar: meta.avatar_url ?? null,
        role: USER_ROLES.BUYER,
    };
}

function mergeSessionUser(supabaseUser) {
    const mapped = mapSupabaseUser(supabaseUser);
    const current = getUser();
    if (current && current.externalId === supabaseUser.id) {
        return {
            ...mapped,
            id: current.id ?? mapped.id,
            name: mapped.hasExplicitName ? mapped.name : (current.name ?? mapped.name),
            hasExplicitName: mapped.hasExplicitName || Boolean(current.hasExplicitName),
            role: current.role ?? mapped.role,
        };
    }
    return mapped;
}

function readOAuthError() {
    const query = new URLSearchParams(window.location.search);
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const read = (key) => query.get(key) ?? hash.get(key);
    const code = read('error');
    if (!code) return null;
    return OAUTH_ERRORS[code] ?? read('error_description') ?? 'Google sign-in failed.';
}

async function applySupabaseSession(sessionData) {
    if (!sessionData?.access_token || !sessionData?.user) {
        clearSession();
        return null;
    }
    setSession({
        token: sessionData.access_token,
        user: mergeSessionUser(sessionData.user),
    });
    return authModel.hydrate();
}

export const authModel = {
    async login(credentials = {}) {
        const email = validEmail(credentials.email ?? credentials.identifier);
        const password = requiredText(credentials.password, 'Password');

        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw new Error(error.message);
        if (!data.session?.access_token || !data.user) {
            throw new Error('Could not sign in. Please try again.');
        }

        return applySupabaseSession(data.session);
    },

    async register(credentials = {}) {
        const name = requiredText(credentials.name, 'Name');
        const email = validEmail(credentials.email);
        const password = requiredText(credentials.password, 'Password');
        if (password.length < 6) {
            throw new Error('Password must be at least 6 characters.');
        }

        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: { data: { full_name: name } },
        });
        if (error) throw new Error(error.message);
        if (!data.session?.access_token || !data.user) {
            throw new Error('Account created! Please check your email to confirm your account.');
        }

        return applySupabaseSession(data.session);
    },

    async signInWithGoogleToken(token, nonce) {
        const { data, error } = await supabase.auth.signInWithIdToken({
            provider: 'google',
            token,
            ...(nonce ? { nonce } : {}),
        });
        if (error) throw new Error(error.message);
        if (!data.session?.access_token || !data.user) {
            throw new Error('Google sign-in failed. Please try again.');
        }

        return applySupabaseSession(data.session);
    },

    async signInWithGoogle() {
        const { error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: { redirectTo: `${window.location.origin}/auth/callback` },
        });
        if (error) throw new Error(error.message);
    },

    async completeOAuthCallback() {
        const oauthError = readOAuthError();
        if (oauthError) throw new Error(oauthError);
        const { data, error } = await supabase.auth.getSession();
        if (error || !data.session) {
            throw new Error('Google sign-in failed. Please try again.');
        }
        return applySupabaseSession(data.session);
    },

    async restoreSession() {
        const { data } = await supabase.auth.getSession();
        if (!data.session) return null;
        return applySupabaseSession(data.session);
    },

    onAuthChange(callback) {
        const { data } = supabase.auth.onAuthStateChange((event, sessionData) => {
            if (!sessionData) {
                clearSession();
                callback?.(null);
                return;
            }
            const current = getUser();
            if (event === 'TOKEN_REFRESHED' && current && current.externalId === sessionData.user?.id) {
                const updated = setSession({
                    token: sessionData.access_token,
                    user: {
                        ...current,
                        ...mergeSessionUser(sessionData.user),
                        id: current.id,
                        role: current.role,
                    },
                });
                callback?.(updated);
                return;
            }
            applySupabaseSession(sessionData).then((user) => callback?.(user));
        });
        return () => data.subscription.unsubscribe();
    },

    async refreshSession() {
        const current = getUser();
        if (!current) return null;
        try {
            const { data, error } = await supabase.auth.refreshSession();
            const nextSession = data?.session;
            if (error || !nextSession?.access_token) return null;
            const merged = nextSession.user ? mergeSessionUser(nextSession.user) : current;
            setSession({
                token: nextSession.access_token,
                user: {
                    ...current,
                    ...merged,
                    id: current.id ?? merged.id,
                    role: current.role ?? merged.role,
                },
            });
            return nextSession.access_token;
        } catch {
            return null;
        }
    },

    async signOut({ preserveReturnTo = false } = {}) {
        try {
            await supabase.auth.signOut();
        } finally {
            clearSession();
            clearLegacySession();
            if (!preserveReturnTo) clearRememberedPage();
        }
    },

    /**
     * Hydrates the in-memory user profile and role from GET /api/v1/me.
     * 401 -> clears the session; network/server error -> preserves the current session.
     */
    async hydrate() {
        const current = getUser();
        const token = getAuthToken();
        if (!token || !current) return null;
        try {
            const me = await http.get('/me');
            const active = getUser();
            if (!active || active.externalId !== current.externalId) return active;
            const meName = String(me?.displayName ?? '').trim();
            const useCurrentName = active.hasExplicitName && isEmailDerivedName(meName, active.email);
            const resolvedName = useCurrentName
                ? active.name
                : (cleanName(meName, active.email) || active.name);
            const store = me?.store ?? me?.sellerProfile ?? null;
            const user = {
                ...active,
                id: me?.id ?? me?.userId ?? active.id,
                name: resolvedName,
                role: normalizeRole(me?.role ?? active.role),
                isActive: me?.isActive ?? active.isActive ?? true,
                phoneNumber: me?.phoneNumber ?? store?.phoneNumber ?? active.phoneNumber ?? '',
                sellerProfile: store,
                storeTitle: store?.title ?? store?.storeName ?? me?.storeName ?? me?.storeTitle ?? active.storeTitle ?? null,
                storeDescription: store?.description ?? me?.storeDescription ?? active.storeDescription ?? null,
            };
            return setSession({ token: getAuthToken() ?? token, user });
        } catch (error) {
            const active = getUser();
            if (!active || active.externalId !== current.externalId) return active;
            if (error?.status === 401) {
                clearSession();
                return null;
            }
            return active;
        }
    },
};
