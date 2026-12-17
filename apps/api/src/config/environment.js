import 'dotenv/config';

const required = ['MONGODB_URI', 'SESSION_SECRET', 'ADMIN_EMAIL', 'ADMIN_ACCESS_TOKEN', 'API_URL'];

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  mongoUri: process.env.MONGODB_URI,
  sessionSecret: process.env.SESSION_SECRET,
  googleClientId: process.env.GOOGLE_CLIENT_ID?.trim(),
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET?.trim(),
  adminEmail: process.env.ADMIN_EMAIL?.trim().toLowerCase(),
  adminAccessToken: process.env.ADMIN_ACCESS_TOKEN?.trim(),
  apiUrl: process.env.API_URL || 'http://localhost:5000',
  webUrl: process.env.WEB_URL || 'http://localhost:5173',
  adminUrl: process.env.ADMIN_URL || 'http://localhost:5174',
  uploadDir: process.env.UPLOAD_DIR || 'public/uploads',
  supabaseUrl: process.env.SUPABASE_URL?.trim(),
  supabaseSecretKey: (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)?.trim(),
  supabaseBucket: (process.env.SUPABASE_STORAGE_BUCKET || 'portfolio-images').trim()
};

export function validateEnvironment() {
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) throw new Error(`Missing environment variables: ${missing.join(', ')}`);
  if (!env.adminEmail || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(env.adminEmail)) {
    throw new Error('ADMIN_EMAIL must be a valid email address.');
  }
  if (String(process.env.ADMIN_ACCESS_TOKEN || '').trim().length < 32) {
    throw new Error('ADMIN_ACCESS_TOKEN must be at least 32 characters. Generate a fresh random token and store it only in the API host secret settings.');
  }
}
