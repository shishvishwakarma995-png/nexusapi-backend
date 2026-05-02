const Redis = require('ioredis');

let redis;

const connectRedis = () => {
  const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
  const isUpstash = redisUrl.startsWith('rediss://');

  redis = new Redis(redisUrl, {
    tls: isUpstash ? { rejectUnauthorized: false } : undefined,
    maxRetriesPerRequest: 3,
    retryStrategy(times) {
      if (times > 3) return null;
      return Math.min(times * 200, 1000);
    },
  });

  redis.on('connect', () => console.log('Redis Connected!'));
  redis.on('error', (err) => console.error('Redis error:', err.message));

  return redis;
};

const getRedis = () => {
  if (!redis) throw new Error('Redis not initialized.');
  return redis;
};

module.exports = { connectRedis, getRedis };