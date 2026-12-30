import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import authRouter from './routes/auth.js';
import productsRouter from './routes/products.js';
import categoriesRouter from './routes/categories.js';
import dashboardRouter from './routes/dashboard.js';
import { requireAuth } from './middleware/auth.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import { connectDB } from './db/connect.js';
import { seedIfEmpty } from './db/seed.js';

// Minimal .env loader: reads server/.env (next to package.json) when it
// exists, without overwriting variables already set in the environment.
// Keeps the project free of an extra dependency for a small file.
const serverRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const envPath = join(serverRoot, '.env');
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (match && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, '');
    }
  }
}

const app = express();

app.use(cors());
app.use(express.json());

// Health check — handy for uptime checks and submission evidence.
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

// Week 6: auth routes are public (register/login); every shop-data
// route — reads included, because stock and prices are the owner's
// private business data — requires a valid Bearer token.
app.use('/api/auth', authRouter);
app.use('/api/products', requireAuth, productsRouter);
app.use('/api/categories', requireAuth, categoriesRouter);
app.use('/api/dashboard', requireAuth, dashboardRouter);

// Unknown /api routes -> consistent JSON 404, then the final error handler.
app.use('/api', notFoundHandler);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Week 4: connect to MongoDB first, seed the demo records if the
// database is empty, and only then start accepting requests.
try {
  await connectDB();
  await seedIfEmpty();
  app.listen(PORT, () => {
    console.log(`StockTrack server running on http://localhost:${PORT}`);
  });
} catch (err) {
  console.error('Failed to start server:', err.message);
  process.exit(1);
}
