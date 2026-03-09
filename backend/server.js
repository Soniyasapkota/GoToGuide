require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const http = require('http');
const { initializeSocket } = require('./src/config/socket');

const { connectDB } = require('./src/config/database');
const { verifyEmailConfig } = require('./src/utils/emailUtils');

const app = express();
const server = http.createServer(app);

// Initialize Socket.io
initializeSocket(server);

// CORS
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:5174'],
  credentials: true
}));

// Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static uploads
app.use(
  '/uploads',
  express.static(path.join(__dirname, 'src', 'uploads'))
);

// Verify email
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





app.use('/api/social', require('./src/routes/socialRoutes'));           // NEW
app.use('/api/trips', require('./src/routes/tripGroupRoutes'));         // NEW
app.use('/api/budgets', require('./src/routes/budgetRoutes'));          // NEW

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ status: 'error', message: 'Route not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    status: 'error',
    message: err.message || 'Internal Server Error'
  });
});

const PORT = process.env.PORT || 4000;

const startServer = async () => {
  try {
    await connectDB();
    server.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`🔌 Socket.io initialized`);
      console.log(`📡 New social system routes active`);
    });
  } catch (err) {
    console.error('❌ Server failed to start:', err);
    process.exit(1);
  }
};

startServer();