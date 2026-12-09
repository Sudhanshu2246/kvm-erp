import dotenv from 'dotenv';

dotenv.config();

const parseIntEnv = (value, fallback) => {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test',
  port: parseIntEnv(process.env.PORT, 5000),
  databaseUrl: process.env.DATABASE_URL || '',
  jwtAccessSecret:
    process.env.JWT_ACCESS_SECRET || 'dev-access-secret-key-change-me-32-chars',
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret-key-change-me-32-chars',
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  clientUrl:
    process.env.CLIENT_URL ||
    'http://localhost:5173,https://kvm-erp.devs.surf',
  uploadDir: process.env.UPLOAD_DIR || 'uploads',
  loginRateLimitMax: parseIntEnv(process.env.LOGIN_RATE_LIMIT_MAX, 20),
  loginRateLimitWindowMs: parseIntEnv(
    process.env.LOGIN_RATE_LIMIT_WINDOW_MS,
    15 * 60 * 1000
  ),
  brevo: {
    apiKey: process.env.BREVO_API_KEY || '',
    senderName: process.env.BREVO_SENDER_NAME || 'Kamla Vidya Mandir',
    senderEmail: process.env.BREVO_SENDER_EMAIL || '',
  },
});
