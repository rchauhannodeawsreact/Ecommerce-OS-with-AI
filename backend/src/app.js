import './config/env.js';
import express from 'express';
import cors from 'cors';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import aiRoutes from './routes/aiRoutes.js';

const app = express();

const normalizeOrigin = (origin) => origin.trim().replace(/\/$/, '');
const configuredOrigins = (process.env.CLIENT_URLS || process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean);

const vercelOrigins = [
  process.env.VERCEL_URL,
  process.env.VERCEL_BRANCH_URL,
  process.env.VERCEL_PROJECT_PRODUCTION_URL,
]
  .filter(Boolean)
  .map((host) => normalizeOrigin(`https://${host}`));

const allowedOrigins = new Set([...configuredOrigins, ...vercelOrigins]);

const isDevelopmentOrigin = (origin) =>
  process.env.NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin);

app.use(cors((req, callback) => {
  const origin = req.header('Origin');
  if (!origin) {
    return callback(null, { origin: true, credentials: true });
  }

  const normalized = normalizeOrigin(origin);
  const requestHost = req.header('x-forwarded-host') || req.header('host');
  const isSameOrigin = Boolean(
    requestHost && (normalized === `https://${requestHost}` || normalized === `http://${requestHost}`)
  );

  const allowed = allowedOrigins.has(normalized) || isDevelopmentOrigin(origin) || isSameOrigin;
  return callback(null, { origin: allowed, credentials: true });
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

const ensureDbConnected = async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    error.statusCode = error.message.includes('MONGODB_URI is not configured') ? 500 : 503;
    next(error);
  }
};

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Meenakshi AI Commerce API is running',
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.use('/api/auth', ensureDbConnected, authRoutes);
app.use('/api/products', ensureDbConnected, productRoutes);
app.use('/api/orders', ensureDbConnected, orderRoutes);
app.use('/api/ai', ensureDbConnected, aiRoutes);

// 404 for unknown API endpoints
app.use('/api', (req, res) => {
  res.status(404).json({ message: 'API route not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.statusCode || 500).json({ message: err.message || 'Server Error' });
});

export default app;
