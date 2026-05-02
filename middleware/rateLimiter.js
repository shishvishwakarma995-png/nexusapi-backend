const { getRedis } = require('../config/redis');

const rateLimiter = async (req, res, next) => {
  try {
    const redis = getRedis();
    const key = req.apiKeyDoc;
    const limit = key.rateLimit.requestsPerMinute;

    const now = Math.floor(Date.now() / 1000);
    const windowStart = now - 60;
    const redisKey = `rl:${key._id}:sliding`;
    const requestId = `${now}:${Math.random()}`;

    const pipeline = redis.pipeline();
    pipeline.zadd(redisKey, now, requestId);
    pipeline.zremrangebyscore(redisKey, '-inf', windowStart);
    pipeline.zcard(redisKey);
    pipeline.expire(redisKey, 70);

    const results = await pipeline.exec();
    const requestCount = results[2][1];

    res.set({
      'X-RateLimit-Limit': limit,
      'X-RateLimit-Remaining': Math.max(0, limit - requestCount),
      'X-RateLimit-Reset': now + 60,
    });

    if (requestCount > limit) {
      req.wasRateLimited = true;
      return res.status(429).json({
        success: false,
        error: 'Rate limit exceeded',
        message: `You have exceeded ${limit} requests per minute.`,
        retryAfter: 60,
      });
    }

    next();
  } catch (error) {
    // If Redis is down, do not block requests
    console.error('Rate limiter error (Redis down?):', error.message);
    next();
  }
};

module.exports = rateLimiter;