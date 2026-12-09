import { env } from './env.js';

const DEFAULT_CLIENT_ORIGINS = [
  'http://localhost:5173',
  'https://kvm-erp.devs.surf',
  'http://kvm-erp.devs.surf',
];

const normalizeOrigin = (value) => value.trim().replace(/\/+$/, '');

const allowedOrigins = Array.from(
  new Set([
    ...DEFAULT_CLIENT_ORIGINS,
    ...env.clientUrl.split(',').map(normalizeOrigin).filter(Boolean),
  ])
);

export const corsOptions = {
  origin(origin, callback) {
    // Allow non-browser clients (Postman, curl, Supertest) with no Origin header
    if (!origin || allowedOrigins.includes(normalizeOrigin(origin))) {
      return callback(null, true);
    }
    return callback(new Error(`Origin ${origin} not allowed by CORS`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};
