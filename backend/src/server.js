import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import connectDB from './config/db.js';
import ensureLocalMongo from './utils/ensureLocalMongo.js';
import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import aiRoutes from './routes/aiRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();

const normalizeOrigin = (origin) => origin.trim().replace(/\/$/, '');
const configuredClientUrls = (process.env.CLIENT_URLS || process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean);
const isDevelopmentOrigin = (origin) =>
  process.env.NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || configuredClientUrls.includes(normalizeOrigin(origin)) || isDevelopmentOrigin(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/ai', aiRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Meenakshi AI Commerce API is running',
    timestamp: new Date().toISOString(),
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: err.message || 'Server Error' });
});

const PORT = process.env.PORT || 5000;
const isProduction = process.env.NODE_ENV === 'production';
const DB_RETRY_DELAY_MS = 5000;

let server;
let retryTimer = null;
let isShuttingDown = false;
let attemptedLocalMongoStart = false;

const startHttpServer = () => {
  if (server || isShuttingDown) return;
  server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use. Stop the existing backend or start with PORT=5001.`);
      process.exit(1);
    }
    throw error;
  });
};

const connectWithRecovery = async () => {
  if (isShuttingDown) return;
  try {
    await connectDB();
    startHttpServer();
  } catch (error) {
    if (isProduction || error.message.includes('MONGODB_URI is not configured')) {
      process.exit(1);
    }

    if (!attemptedLocalMongoStart) {
      attemptedLocalMongoStart = true;
      const localResult = await ensureLocalMongo();
      if (localResult.started) {
        try {
          await connectDB();
          startHttpServer();
          return;
        } catch (retryError) {
          error = retryError;
        }
      }
    }

    console.error(`MongoDB unavailable (${error.message}). Retrying in ${DB_RETRY_DELAY_MS / 1000}s...`);
    retryTimer = setTimeout(() => {
      retryTimer = null;
      connectWithRecovery();
    }, DB_RETRY_DELAY_MS);
  }
};

const shutdown = (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  if (retryTimer) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }

  const finish = () => {
    if (signal === 'SIGUSR2') {
      process.kill(process.pid, 'SIGUSR2');
    } else {
      process.exit(0);
    }
  };

  const closeDatabase = () => {
    if (mongoose.connection.readyState !== 0) {
      mongoose.connection.close().catch(() => {}).finally(finish);
    } else {
      finish();
    }
  };

  if (server) {
    server.close(closeDatabase);
    server.closeAllConnections?.();
  } else {
    closeDatabase();
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.once('SIGUSR2', () => shutdown('SIGUSR2'));

connectWithRecovery();
