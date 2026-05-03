⚡ NexusAPI — Backend
A highly scalable usage-based API Gateway and metering engine built with Node.js, Express, MongoDB, and Redis.

🌐 Live URL
https://nexusapi-backend-vfhu.onrender.com

🛠️ Tech Stack
| Technology | Purpose |
| --- | --- |
| Node.js & Express | Core API & Gateway Server |
| MongoDB (Mongoose) | Primary Database |
| Upstash Redis | Fast In-Memory Rate Limiting |
| JSON Web Tokens (JWT) | User Authentication |
| Crypto | API Key SHA-256 Hashing |
| Render | Cloud Deployment |

✅ Features
🛡️ API Gateway Proxy
- Intercepts requests and validates API Keys via URL, Header, or Bearer token
- Seamlessly forwards requests to external upstream URLs (e.g. PokeAPI)
- Attaches custom headers (`X-Gateway`, `X-RateLimit-Limit`)

⏱️ Redis Rate Limiting
- Highly optimized sliding-window rate limit algorithm
- Enforces strict limits based on the user's current subscription plan
- Blocks overage requests with `429 Too Many Requests`

🔐 Security
- Passwords hashed via Bcrypt
- API keys hashed via SHA-256 (raw keys are NEVER stored in the database)
- Strict CORS policies configured for the Vercel frontend
- JWT access and refresh token mechanics

📝 Async Request Logging
- Non-blocking logging pipeline pushes gateway requests to MongoDB
- Records timestamps, status codes, latencies, and request paths
- Auto-deletes logs older than 90 days

💳 Billing
- Mock payment controller for subscription tier upgrades
- Dynamically updates rate-limiting parameters based on active plan

📁 Project Structure
```text
backend/
├── config/
│   ├── db.js                # MongoDB connection
│   └── redis.js             # Upstash Redis connection
├── controllers/
│   ├── analyticsController.js # Aggregates logs for charts
│   ├── apiController.js     # Manages upstream APIs
│   ├── apiKeyController.js  # Generates & revokes keys
│   ├── authController.js    # Login, register, profile
│   ├── gatewayController.js # Core proxy logic
│   └── paymentController.js # Subscription upgrades
├── middleware/
│   ├── auth.js              # JWT verifier
│   ├── errorHandler.js      # Global error responses
│   ├── rateLimiter.js       # Redis sliding window logic
│   ├── requestLogger.js     # Async MongoDB logger
│   └── validateApiKey.js    # SHA-256 key checker
├── models/
│   ├── Api.js               # Upstream API Schemas
│   ├── ApiKey.js            # Key storage & prefixes
│   ├── UsageLog.js          # Gateway logs
│   └── User.js              # User profiles & billing
├── routes/
│   ├── analytics.js
│   ├── apis.js
│   ├── auth.js
│   ├── gateway.js
│   ├── keys.js
│   └── payment.js
└── server.js                # Entry point
```

🔧 Local Setup
```bash
# Clone
git clone https://github.com/shishvishwakarma995-png/nexusapi-backend
cd nexusapi-backend

# Install dependencies
npm install

# Start Development Server (Nodemon)
npm run dev

# Start Production Server
npm start
```

🔑 Environment Variables
Create a `.env` file in the root directory:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/nexusapi
REDIS_URL=rediss://default:<password>@<upstash-url>:6379
JWT_ACCESS_SECRET=your_super_secret_access_key
JWT_REFRESH_SECRET=your_super_secret_refresh_key
JWT_ACCESS_EXPIRE=15m
JWT_REFRESH_EXPIRE=7d
CLIENT_URL=http://localhost:3000
```

📱 Core API Routes
| Route | Method | Description |
| --- | --- | --- |
| `/gateway/:apiKey/*` | `ANY` | The core proxy endpoint |
| `/api/auth/register` | `POST` | Create a new account |
| `/api/auth/login` | `POST` | Authenticate and get JWT |
| `/api/keys/generate` | `POST` | Create a new SHA-256 API key |
| `/api/analytics/overview` | `GET` | Get overall usage metrics |
| `/api/payment/upgrade` | `POST` | Upgrade subscription tier |

🚀 Deployment
- **Platform**: Render
- **Auto-deploy**: Push to `main` branch
- **Build command**: `yarn` or `npm install`
- **Start command**: `node server.js`
