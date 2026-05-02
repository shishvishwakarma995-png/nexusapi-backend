const UsageLog = require('../models/UsageLog');
const ApiKey = require('../models/ApiKey');

const requestLogger = (req, res, next) => {
  const startTime = Date.now();
  const originalEnd = res.end.bind(res);

  res.end = function (chunk, encoding) {
    const latency = Date.now() - startTime;

    saveLog({
      req,
      statusCode: res.statusCode,
      latency,
      responseSize: chunk ? Buffer.byteLength(chunk) : 0,
    }).catch((err) => console.error('Log save error:', err));

    return originalEnd(chunk, encoding);
  };

  next();
};

async function saveLog({ req, statusCode, latency, responseSize }) {
  try {
    const key = req.apiKeyDoc;
    if (!key) return;

    const isError = statusCode >= 400;

    await UsageLog.create({
      apiKeyId: key._id,
      apiId: key.apiId._id || key.apiId,
      userId: key.userId._id || key.userId,
      method: req.method,
      endpoint: req.path || '/',
      upstreamUrl: `${req.apiDoc?.baseUrl || ''}${req.path || '/'}`,
      statusCode,
      latency,
      ip: req.ip || 'unknown',
      userAgent: req.headers['user-agent'] || 'unknown',
      requestSize: parseInt(req.headers['content-length'] || '0'),
      responseSize,
      wasRateLimited: req.wasRateLimited || false,
      errorMessage: isError ? `HTTP ${statusCode}` : null,
      timestamp: new Date(),
    });

    const updateOps = { $inc: { 'usage.totalRequests': 1, 'usage.currentMonthRequests': 1 } };
    if (isError) updateOps.$inc['usage.totalErrors'] = 1;

    await ApiKey.findByIdAndUpdate(key._id, updateOps);
  } catch (err) {
    console.error('Failed to save usage log:', err.message);
  }
}

module.exports = requestLogger;