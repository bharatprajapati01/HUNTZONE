import http from 'node:http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import apiRoutes from './routes/index.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { initSockets } from './sockets/index.js';

const app = express();
app.disable('x-powered-by');
// Render and similar hosts sit behind a proxy; trust one hop so rate limiting sees the real client IP.
app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: env.clientOrigin, credentials: true }));
app.use(express.json({ limit: '100kb' }));

app.use('/api', apiRoutes);
app.use(notFound);
app.use(errorHandler);

const server = http.createServer(app);
const io = initSockets(server);
app.set('io', io);

async function start() {
  try {
    await connectDB();
  } catch (err) {
    console.error('[db] Connection failed:', err.message);
    console.error('[db] Starting API without database. Auth routes will fail until MongoDB is reachable.');
  }
  server.listen(env.port, () => console.log(`[api] HUNTZONE API on http://localhost:${env.port}`));
}

start();
