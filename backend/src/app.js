import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { corsOptions } from './config/cors.js';
import apiRoutes from './routes/index.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();

app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(cors(corsOptions));
if (!env.isTest) {
  app.use(morgan(env.isProd ? 'combined' : 'dev'));
}
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use(
  '/uploads',
  express.static(path.resolve(process.cwd(), env.uploadDir))
);

app.get('/health', (_req, res) => {
  res.json({
    success: true,
    data: {
      status: 'ok',
      school: 'Kamla Vidya Mandir',
      timestamp: new Date().toISOString(),
    },
    message: 'API is healthy',
    meta: null,
  });
});

app.use('/api/v1', apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
