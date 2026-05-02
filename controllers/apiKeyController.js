const ApiKey = require('../models/ApiKey');
const Api = require('../models/Api');
const { generateRawKey, hashKey, getKeyPrefix, getPlanLimits } = require('../services/keyService');
// POST /api/keys/generate
const generateKey = async (req, res) => {
  try {
    const { apiId, name, plan = 'free' } = req.body;
    const api = await Api.findOne({ _id: apiId, userId: req.user.id, status: 'active' });
    if (!api) {
      return res.status(404).json({
        success: false,
        message: 'API not found or not active',
      });
    }

    const rawKey = generateRawKey('live');
    const keyHash = hashKey(rawKey);
    const keyPrefix = getKeyPrefix(rawKey);
    const limits = getPlanLimits(plan);

    const apiKey = await ApiKey.create({
      apiId,
      userId: req.user.id,
      name,
      keyHash,
      keyPrefix,
      plan,
      rateLimit: limits,
    });

    // Raw key is returned ONLY ONCE here — never stored in plain text
    res.status(201).json({
      success: true,
      message: 'API Key generated! Copy it now — it will not be shown again.',
      data: {
        id: apiKey._id,
        name: apiKey.name,
        key: rawKey,
        keyPrefix,
        plan: apiKey.plan,
        rateLimit: apiKey.rateLimit,
        status: apiKey.status,
        createdAt: apiKey.createdAt,
      },
    });
  } catch (error) {
    console.error('Generate key error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
// GET /api/keys
const getKeys = async (req, res) => {
  try {
    const { apiId, status } = req.query;
    const filter = { userId: req.user.id };
    if (apiId) filter.apiId = apiId;
    if (status) filter.status = status;
    const keys = await ApiKey.find(filter)
      .populate('apiId', 'name baseUrl')
      .sort({ createdAt: -1 });

    // Never return keyHash to frontend
    const safeKeys = keys.map((k) => {
      const obj = k.toObject();
      delete obj.keyHash;
      return obj;
    });

    res.status(200).json({
      success: true,
      data: { keys: safeKeys, total: keys.length },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
// PATCH /api/keys/:id/revoke
const revokeKey = async (req, res) => {
  try {
    const { reason = 'Manually revoked by user' } = req.body;
    const key = await ApiKey.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id, status: 'active' },
      { status: 'revoked', revokedAt: new Date(), revokedReason: reason },
      { new: true }
    );

    if (!key) {
      return res.status(404).json({
        success: false,
        message: 'Key not found or already revoked',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Key revoked — no further requests will be accepted',
      data: { id: key._id, status: key.status, revokedAt: key.revokedAt },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
// POST /api/keys/:id/rotate
const rotateKey = async (req, res) => {
  try {
    const oldKey = await ApiKey.findOne({
      _id: req.params.id,
      userId: req.user.id,
      status: 'active',
    });
    if (!oldKey) {
      return res.status(404).json({
        success: false,
        message: 'Key not found or not active',
      });
    }

    const rawKey = generateRawKey('live');
    const keyHash = hashKey(rawKey);
    const keyPrefix = getKeyPrefix(rawKey);

    const newKey = await ApiKey.create({
      apiId: oldKey.apiId,
      userId: oldKey.userId,
      name: oldKey.name + ' (rotated)',
      keyHash,
      keyPrefix,
      plan: oldKey.plan,
      rateLimit: oldKey.rateLimit,
      rotatedFrom: oldKey._id,
    });

    await ApiKey.findByIdAndUpdate(oldKey._id, {
      status: 'revoked',
      revokedAt: new Date(),
      revokedReason: 'Key rotated',
    });

    res.status(201).json({
      success: true,
      message: 'Key rotated! Copy your new key — it will not be shown again.',
      data: {
        id: newKey._id,
        name: newKey.name,
        key: rawKey,
        keyPrefix,
        plan: newKey.plan,
        rateLimit: newKey.rateLimit,
        rotatedFrom: oldKey._id,
        createdAt: newKey.createdAt,
      },
    });
  } catch (error) {
    console.error('Rotate key error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
// GET /api/keys/:id/stats
const getKeyStats = async (req, res) => {
  try {
    const key = await ApiKey.findOne({ _id: req.params.id, userId: req.user.id }).select('-keyHash');
    if (!key) {
      return res.status(404).json({ success: false, message: 'Key not found' });
    }

    const usagePct = Math.round(
      (key.usage.currentMonthRequests / key.rateLimit.requestsPerMonth) * 100
    );

    res.status(200).json({
      success: true,
      data: {
        key: key.toObject(),
        usagePercentage: usagePct,
        remainingRequests: key.rateLimit.requestsPerMonth - key.usage.currentMonthRequests,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
module.exports = { generateKey, getKeys, revokeKey, rotateKey, getKeyStats };