import 'dotenv/config';

const DEV_SECRET = 'dev-only-insecure-secret';
const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';

// Production must be configured explicitly. Development falls back to local defaults with a warning.
const problems = [];
if (isProd) {
  if (!process.env.MONGODB_URI) problems.push('MONGODB_URI is required');
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET === DEV_SECRET || process.env.JWT_SECRET.length < 32) {
    problems.push('JWT_SECRET must be set to a random string of at least 32 characters');
  }
  if (!process.env.CLIENT_ORIGIN || process.env.CLIENT_ORIGIN.startsWith('http://localhost')) {
    problems.push('CLIENT_ORIGIN must be your deployed client URL (https://...)');
  }
  if (problems.length) {
    console.error('[config] Refusing to start in production:\n - ' + problems.join('\n - '));
    process.exit(1);
  }
} else if (!process.env.JWT_SECRET) {
  console.warn('[config] JWT_SECRET is not set; using an insecure development secret.');
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/huntzone',
  jwtSecret: process.env.JWT_SECRET || DEV_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  nodeEnv,
  isProd,
};
