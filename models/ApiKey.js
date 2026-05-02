const mongoose = require('mongoose');
const apiKeySchema = new mongoose.Schema(
  {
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

    name: {
      type: String,
      required: [true, 'Key name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },

    // Hashed key — plain text is never stored in DB
    keyHash: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    // Prefix shown to users (e.g. nx_live_8f3a...)
    keyPrefix: { type: String, required: true },
    status: {
      type: String,
      enum: ['active', 'revoked', 'expired'],
      default: 'active',
      index: true,
    },

    plan: {
      type: String,
      enum: ['free', 'starter', 'pro', 'enterprise'],
      default: 'free',
    },

    rateLimit: {
      requestsPerMinute: { type: Number, default: 60 },
      requestsPerMonth: { type: Number, default: 1000 },
    },

    usage: {
      totalRequests: { type: Number, default: 0 },
      totalErrors: { type: Number, default: 0 },
      currentMonthRequests: { type: Number, default: 0 },
    },

    rotatedFrom: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ApiKey',
      default: null,
    },
    
    lastUsedAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null },
    revokedAt: { type: Date, default: null },
    revokedReason: { type: String, default: null },
  },
  { timestamps: true }
);

apiKeySchema.index({ keyHash: 1, status: 1 });
apiKeySchema.index({ userId: 1, status: 1 });
module.exports = mongoose.model('ApiKey', apiKeySchema);