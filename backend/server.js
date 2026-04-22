require('dotenv').config();
const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const http = require('http');
const { initializeSocket } = require('./src/config/socket');

const { connectDB } = require('./src/config/database');
const { verifyEmailConfig } = require('./src/utils/emailUtils');
const { scheduleBookingStatusUpdates } = require('./src/bookingStatusUpdater');

const app = express();
const server = http.createServer(app);

app.set('trust proxy', 1);


initializeSocket(server);

const allowedOrigins = [
  'https://go-to-guide.vercel.app',
  'http://localhost:3000',
  'http://localhost:5173',
  'http://localhost:5174'
];

app.use(cors({
  origin: function(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      console.log('CORS blocked origin:', origin);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));
app.use(helmet());
app.use(cookieParser());

// ── Global limiter: raised to 500 req/15min per IP ──────────────────────────
// A single logged-in user navigating the app generates ~15 API calls per page
// (Header: 3 calls on mount, Dashboard: 5 calls, polling: 2/min).
// 200 req/15min = ~13/min which is hit within 2-3 page navigations.
// 500 req/15min = ~33/min — comfortable for real use while still blocking bots.
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },  
  message: { status: 'error', message: 'Too many requests, please try again later.' }
});
app.use('/api/', globalLimiter);

// ── Auth limiter: strict — 20 attempts per 15min (brute-force protection) ───
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },  
  message: { status: 'error', message: 'Too many attempts, please try again in 15 minutes.' }
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/forgot-password', authLimiter);

// Body parsers
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Static uploads
app.use(
  '/uploads',
  (req, res, next) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
  },
  express.static(path.join(__dirname, 'src', 'uploads'))
);

verifyEmailConfig();

app.use('/api/auth', require('./src/routes/authRoutes'));
app.use('/api/admin', require('./src/routes/adminRoutes'));
app.use('/api/users', require('./src/routes/userRoutes'));
app.use('/api/tours', require('./src/routes/tourRoutes'));
app.use('/api/upload', require('./src/routes/uploadRoutes'));
app.use('/api/weather', require('./src/routes/weatherRoutes'));
app.use('/api/profile', require('./src/routes/profileRoutes'));
app.use('/api/messages', require('./src/routes/messageRoutes'));
app.use('/api/bookings', require('./src/routes/bookingRoutes'));
app.use('/api/withdrawals', require('./src/routes/withdrawalRoutes'));
app.use('/api/trip-planner', require('./src/routes/tripPlannerRoutes'));
app.use('/api/budgets', require('./src/routes/budgetRoutes'));
app.use('/api/khalti', require('./src/routes/khaltiRoutes'));
app.use('/api/notifications', require('./src/routes/notificationRoutes'));
app.use('/api/reviews', require('./src/routes/reviewRoutes'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

app.use((req, res) => {
  res.status(404).json({ status: 'error', message: 'Route not found' });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    status: 'error',
    message: process.env.NODE_ENV === 'production'
      ? 'Internal Server Error'
      : (err.message || 'Internal Server Error')
  });
});

const PORT = process.env.PORT || 4000;

const startServer = async () => {
  try {
    await connectDB();
    scheduleBookingStatusUpdates();
    server.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`🔌 Socket.io initialized`);
    });
  } catch (err) {
    console.error('❌ Server failed to start:', err);
    process.exit(1);
  }
};

startServer();