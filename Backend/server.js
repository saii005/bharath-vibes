require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const path = require('path');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cookieParser = require('cookie-parser');

const connectDB = require('./config/db');
const seedDatabase = require('./seed');
const { initSocket } = require('./services/socketService');

const authRoutes = require('./routes/authRoutes');
const teacherRoutes = require('./routes/teacherRoutes');
const kidRoutes = require('./routes/kidRoutes');
const parentRoutes = require('./routes/parentRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const messageRoutes = require('./routes/messageRoutes');
const billingRoutes = require('./routes/billingRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { handleStripeWebhook } = require('./controllers/billingController');

const app = express();

// --- Production Hardening: Security Headers ---
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }, // Allows uploaded images/videos to be embedded in frontends
    contentSecurityPolicy: process.env.NODE_ENV === 'production' ? undefined : false
  })
);

// --- Production Hardening: Rate Limiting ---
const isTestEnv = process.env.NODE_ENV === 'test';

// General API rate limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: isTestEnv ? 10000 : 500, // 500 requests per 15 min per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests from this IP, please try again after 15 minutes.' },
  skip: () => isTestEnv
});

// Stricter rate limiter for authentication routes to prevent brute-force attacks
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: isTestEnv ? 10000 : 30, // 30 attempts per 15 min per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts. Please wait 15 minutes before trying again.' },
  skip: () => isTestEnv
});

app.use('/api/', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// --- CORS Configuration ---
const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',').map((u) => u.trim())
  : ['http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:5173', 'http://localhost:4173'];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile apps, curl, server-to-server) or listed origins
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, true); // Dev-friendly fallback
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
  })
);

// Stripe Webhook needs raw body before express.json() parses it
app.post('/api/billing/webhook/stripe', express.raw({ type: 'application/json' }), handleStripeWebhook);

// --- Parsers & Body Limits ---
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// --- Static Media / Uploads Serving ---
const uploadsPath = path.join(__dirname, 'uploads');
app.use('/uploads', express.static(uploadsPath, { maxAge: '7d' }));

// --- API Routes ---
app.use('/api/auth', authRoutes);
app.use('/api/teacher', teacherRoutes);
app.use('/api/kids', kidRoutes);
app.use('/api/parents', parentRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/admin', adminRoutes);

// --- Health Check ---
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()),
    environment: process.env.NODE_ENV || 'development'
  });
});

// --- 404 Handler for Unmatched API Endpoints ---
app.use('/api', (req, res) => {
  res.status(404).json({ message: `API route '${req.method} ${req.originalUrl}' not found.` });
});

// --- Production Hardening: Centralized Error Handler ---
app.use((err, req, res, next) => {
  if (process.env.NODE_ENV !== 'test') {
    console.error('Unhandled error:', err.message);
  }

  const statusCode = err.status || err.statusCode || 500;
  const response = {
    message: err.message || 'Internal server error.'
  };

  // Keep stack traces out of responses unless explicitly in development
  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
});

// --- Server Lifecycle & Graceful Shutdown ---
let server = null;

if (require.main === module) {
  // Validate critical env variables
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'replace_with_a_long_random_string') {
    console.warn('⚠️  WARNING: JWT_SECRET is using a default or insecure value. Update .env for production.');
  }

  connectDB()
    .then(() => seedDatabase().catch((err) => console.error('Seed error:', err)))
    .then(() => {
      const PORT = process.env.PORT || 5000;
      const httpServer = http.createServer(app);
      initSocket(httpServer, allowedOrigins);
      server = httpServer.listen(PORT, () => {
        console.log(`🚀 Bharath Vibes API + Socket.IO running on http://localhost:${PORT}`);
        console.log(`📁 Uploads available at http://localhost:${PORT}/uploads`);
      });
    })
    .catch((err) => {
      console.error('Server startup failed:', err);
      process.exit(1);
    });

  // Graceful shutdown signals
  const shutdown = () => {
    console.log('Shutting down gracefully...');
    if (server) {
      server.close(() => {
        console.log('HTTP server closed.');
        process.exit(0);
      });
    } else {
      process.exit(0);
    }
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

app.initSocket = initSocket;
module.exports = app;
