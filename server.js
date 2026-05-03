const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const dotenv = require('dotenv');

dotenv.config();

const connectDB = require('./config/db');
const { connectRedis } = require('./config/redis');
const authRoutes = require('./routes/auth');
const apiRoutes = require('./routes/apis');
const keyRoutes = require('./routes/keys');
const gatewayRoutes = require('./routes/gateway');
const analyticsRoutes = require('./routes/analytics');
const paymentRoutes = require('./routes/payment');
const stripeWebhookRoutes = require('./routes/stripeWebhook');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(helmet());

app.use(cors({
  origin: (origin, callback) => {
    const allowedOrigins = [
      process.env.CLIENT_URL,
      'http://localhost:3000',
      'https://nexusapi-frontend.vercel.app'
    ];
    // Allow requests with no origin (like mobile apps or curl)
    if (!origin) return callback(null, true);
    
    const isVercel = /\.vercel\.app$/.test(origin);
    if (allowedOrigins.includes(origin) || isVercel) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key'],
}));

// Stripe Webhook MUST be registered BEFORE express.json() parses the body
app.use('/api/webhook', express.raw({ type: 'application/json' }), stripeWebhookRoutes);

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

if (process.env.NODE_ENV === 'development') app.use(morgan('dev'));

// Authenticated routes
app.use('/api/auth', authRoutes);
app.use('/api/apis', apiRoutes);
app.use('/api/keys', keyRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/payment', paymentRoutes);

// Gateway — uses its own API key validation (not JWT)
app.use('/gateway', gatewayRoutes);

app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'NexusAPI is running!',
    timestamp: new Date().toISOString(),
  });
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} does not exist` });
});

app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  connectRedis();

  app.listen(PORT, () => {
    console.log(`\n🚀 NexusAPI is running!`);
    console.log(`📍 Port: ${PORT}`);
    console.log(`🌐 Gateway: http://localhost:${PORT}/gateway/<your-key>/path`);
    console.log(`❤️  Health: http://localhost:${PORT}/health\n`);
  });
};

startServer();