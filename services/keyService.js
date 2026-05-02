const crypto = require('crypto');

const generateRawKey = (env) => {
  env = env || 'live';
  const randomPart = crypto.randomBytes(20).toString('hex');
  return 'nx_' + env + '_' + randomPart;
};

const hashKey = (rawKey) => {
  return crypto.createHash('sha256').update(rawKey).digest('hex');
};

const getKeyPrefix = (rawKey) => {
  return rawKey.substring(0, 20) + '...';
};

const verifyKey = (rawKey, storedHash) => {
  const incomingHash = hashKey(rawKey);
  return crypto.timingSafeEqual(
    Buffer.from(incomingHash, 'hex'),
    Buffer.from(storedHash, 'hex')
  );
};

const getPlanLimits = (plan) => {
  const limits = {
    free:       { requestsPerMinute: 10,   requestsPerMonth: 1000 },
    starter:    { requestsPerMinute: 60,   requestsPerMonth: 50000 },
    pro:        { requestsPerMinute: 300,  requestsPerMonth: 200000 },
    enterprise: { requestsPerMinute: 1000, requestsPerMonth: 999999999 },
  };
  return limits[plan] || limits.free;
};

module.exports = { generateRawKey, hashKey, getKeyPrefix, verifyKey, getPlanLimits };