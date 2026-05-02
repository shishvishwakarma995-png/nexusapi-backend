const ApiKey = require('../models/ApiKey');
const { hashKey } = require('../services/keyService');

const validateApiKey = async (req, res, next) => {
  try {
    // Accept key from:
    // 1. URL param /:apiKey (gateway route)
    // 2. X-API-Key header
    // 3. Authorization: Bearer <key>
    const rawKey =
      req.params.apiKey ||
      req.headers['x-api-key'] ||
      (req.headers.authorization?.startsWith('Bearer ')
        ? req.headers.authorization.split(' ')[1]
        : null);

    if (!rawKey) {
      return res.status(401).json({
        success: false,
        error: 'Missing API key',
        message: 'Provide your key via URL path, X-API-Key header, or Authorization: Bearer <key>',
      });
    }

    const keyHash = hashKey(rawKey);

    const apiKeyDoc = await ApiKey.findOne({ keyHash })
      .populate('apiId', 'name baseUrl status')
      .populate('userId', 'name email plan');

    if (!apiKeyDoc) {
      return res.status(401).json({
        success: false,
        error: 'Invalid API key',
        message: 'The provided API key is invalid.',
      });
    }

    if (apiKeyDoc.status === 'revoked') {
      return res.status(403).json({
        success: false,
        error: 'Revoked API key',
        message: 'This API key has been revoked. Please generate a new one.',
      });
    }

    if (apiKeyDoc.status === 'expired' || (apiKeyDoc.expiresAt && apiKeyDoc.expiresAt < new Date())) {
      return res.status(403).json({
        success: false,
        error: 'Expired API key',
        message: 'This API key has expired. Please generate a new one.',
      });
    }

    if (!apiKeyDoc.apiId || apiKeyDoc.apiId.status !== 'active') {
      return res.status(403).json({
        success: false,
        error: 'API not active',
        message: 'The API associated with this key is not active.',
      });
    }

    req.apiKeyDoc = apiKeyDoc;
    req.apiDoc = apiKeyDoc.apiId;
    req.userDoc = apiKeyDoc.userId;

    // Update lastUsedAt async — do not block gateway
    ApiKey.findByIdAndUpdate(apiKeyDoc._id, { lastUsedAt: new Date() }).exec();

    next();
  } catch (error) {
    console.error('Validate API key error:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

module.exports = validateApiKey;