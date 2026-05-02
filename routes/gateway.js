const express = require('express');
const router = express.Router();

const validateApiKey = require('../middleware/validateApiKey');
const rateLimiter = require('../middleware/rateLimiter');
const requestLogger = require('../middleware/requestLogger');
const { proxyRequest } = require('../controllers/gatewayController');

// Middleware chain — ORDER MATTERS
// 1. Validate key  2. Rate limit  3. Log  4. Proxy

// Match /:apiKey followed by any path (including just the key alone)
router.all('/:apiKey/*', validateApiKey, rateLimiter, requestLogger, proxyRequest);
router.all('/:apiKey', validateApiKey, rateLimiter, requestLogger, proxyRequest);

module.exports = router;