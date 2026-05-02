const mongoose = require('mongoose');

const apiSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: [true, 'API name is required'], trim: true, minlength: 2, maxlength: 100 },
  description: { type: String, trim: true, maxlength: 500, default: '' },
  baseUrl: {
    type: String,
    required: [true, 'Base URL is required'],
    trim: true,
    validate: {
      validator: function(v) { return v.startsWith('http://') || v.startsWith('https://'); },
      message: 'Please enter a valid URL starting with http or https'
    }
  },
  status: { type: String, enum: ['active', 'paused', 'deleted'], default: 'active' },
  tags: [{ type: String, trim: true, lowercase: true }],
  totalRequests: { type: Number, default: 0 },
  totalErrors: { type: Number, default: 0 },
}, { timestamps: true });

apiSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model('Api', apiSchema);