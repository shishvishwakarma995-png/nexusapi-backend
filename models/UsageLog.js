const mongoose = require('mongoose');

const usageLogSchema = new mongoose.Schema(
  {
    apiKeyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ApiKey',
      required: true,
      index: true,
    },
    apiId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Api',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    method: {
      type: String,
      enum: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'],
      required: true,
    },
    endpoint: {
      type: String,
      required: true,
      trim: true,
    },
    upstreamUrl: { type: String, default: '' },
    statusCode: { type: Number, required: true, index: true },
    latency: { type: Number, required: true },
    ip: { type: String, default: 'unknown' },
    userAgent: { type: String, default: 'unknown' },
    requestSize: { type: Number, default: 0 },
    responseSize: { type: Number, default: 0 },
    wasRateLimited: { type: Boolean, default: false },
    errorMessage: { type: String, default: null },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  {
    timestamps: false,
  }
);

// Critical indexes for fast dashboard queries
usageLogSchema.index({ apiKeyId: 1, timestamp: -1 });
usageLogSchema.index({ userId: 1, timestamp: -1 });
usageLogSchema.index({ apiId: 1, timestamp: -1 });
usageLogSchema.index({ timestamp: -1 });
usageLogSchema.index({ statusCode: 1, timestamp: -1 });

// Auto-delete logs older than 90 days
usageLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

module.exports = mongoose.model('UsageLog', usageLogSchema);