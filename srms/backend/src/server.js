import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import courseRoutes from './routes/courses.js';
import markRoutes from './routes/marks.js';
import tabRoutes from './routes/tabulation.js';
import windowRoutes from './routes/windows.js';
import registrationRoutes from './routes/registration.js';
import { pool } from './db.js';

const app = express();
const production = process.env.NODE_ENV === 'production';
const frontendOrigin = process.env.FRONTEND_ORIGIN;

if (production && !frontendOrigin) throw new Error('FRONTEND_ORIGIN is required in production');
if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET must be set in backend/.env');
if (production && process.env.JWT_SECRET.length < 32) {
  throw new Error('Production JWT_SECRET must be a random value of at least 32 characters');
}
if (production && ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'].some((key) => !process.env[key])) {
  throw new Error('DB_HOST, DB_USER, DB_PASSWORD, and DB_NAME must all be set in production');
}

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (production) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});
app.use(cors({
  origin(origin, callback) {
    const allowed = frontendOrigin ? frontendOrigin.split(',').map((value) => value.trim()) : ['http://localhost:5173'];
    if (!origin || allowed.includes(origin)) return callback(null, true);
    const error = new Error('Origin not allowed by CORS');
    error.status = 403;
    return callback(error);
  },
}));
app.use(express.json({ limit: '100kb' }));

app.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
  } catch {
    res.status(503).json({ status: 'unavailable' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/marks', markRoutes);
app.use('/api/tabulation', tabRoutes);
app.use('/api/windows', windowRoutes);
app.use('/api/registration', registrationRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  const status = [403, 413].includes(err.status) ? err.status : 500;
  res.status(status).json({ error: status === 403 ? 'Origin not allowed' : status === 413 ? 'Request body is too large' : 'Server error' });
});

const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`SRMS API running on http://localhost:${port}`));
