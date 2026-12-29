import mongoose from 'mongoose';
import app from './app.js';
import connectDB from './config/db.js';
import ensureLocalMongo from './utils/ensureLocalMongo.js';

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
