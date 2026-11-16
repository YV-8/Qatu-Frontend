const required = [
    'VITE_APP_ENV', 'VITE_API_BASE_URL',
    'VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY',
    'VITE_SUPABASE_STORAGE_BUCKET',
];

for (const key of required) {
    if (!import.meta.env[key]) {
        throw new Error(`Falta la variable de entorno: ${key}`);
    }
}

export const env = Object.freeze({
    appEnv: import.meta.env.VITE_APP_ENV,
    isProd: import.meta.env.VITE_APP_ENV === 'production',
    apiBaseUrl: import.meta.env.VITE_API_BASE_URL,
    supabaseUrl: import.meta.env.VITE_SUPABASE_URL,
    supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
    supabaseStorageBucket: import.meta.env.VITE_SUPABASE_STORAGE_BUCKET,
    googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '',
    debug: import.meta.env.VITE_ENABLE_DEBUG_LOGS === 'true',
});
