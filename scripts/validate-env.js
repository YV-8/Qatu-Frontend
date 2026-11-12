import { loadEnv } from 'vite';

const mode = process.argv[2];
if (!['staging', 'production'].includes(mode)) {
  console.error('Uso: node scripts/validate-env.js <staging|production>');
  process.exit(1);
}

const required = [
  'VITE_APP_ENV',
  'VITE_API_BASE_URL',
  'VITE_SUPABASE_URL',
  'VITE_SUPABASE_ANON_KEY',
  'VITE_SUPABASE_STORAGE_BUCKET',
];

// En CI las variables vienen de process.env; en local, de los archivos .env
const env = { ...loadEnv(mode, process.cwd(), 'VITE_'), ...process.env };
const missing = required.filter((key) => !env[key]);

if (missing.length) {
  console.error(`Faltan variables para "${mode}": ${missing.join(', ')}`);
  process.exit(1);
}
console.log(`Variables OK para "${mode}"`);
