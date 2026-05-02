const axios = require('axios');

const proxyRequest = async (req, res) => {
  const apiDoc = req.apiDoc;
  const startTime = Date.now();

  // Strip the API key prefix from the path
  // Route: /gateway/:apiKey/* — req.params[0] holds the wildcard part
  const upstreamPath = req.params[0] ? `/${req.params[0]}` : '/';
  const queryString = Object.keys(req.query).length
    ? '?' + new URLSearchParams(req.query).toString()
    : '';

  const upstreamUrl = `${apiDoc.baseUrl}${upstreamPath}${queryString}`;

  try {
    const response = await axios({
      method: req.method,
      url: upstreamUrl,
      headers: {
        'Content-Type': req.headers['content-type'] || 'application/json',
        'User-Agent': 'NexusAPI-Gateway/1.0',
        'Accept': req.headers['accept'] || 'application/json',
      },
      data: ['POST', 'PUT', 'PATCH'].includes(req.method) ? req.body : undefined,
      timeout: 10000,
      validateStatus: () => true,
    });

    res.set('X-Gateway-Latency', `${Date.now() - startTime}ms`);
    res.set('X-Gateway', 'NexusAPI');

    return res.status(response.status).json(response.data);
  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      return res.status(502).json({
        success: false,
        error: 'Bad Gateway',
        message: 'Could not connect to upstream API.',
      });
    }
    if (error.code === 'ETIMEDOUT' || error.code === 'ECONNABORTED') {
      return res.status(504).json({
        success: false,
        error: 'Gateway Timeout',
        message: 'Upstream API did not respond within 10 seconds.',
      });
    }
    console.error('Gateway proxy error:', error.message);
    return res.status(500).json({ success: false, error: 'Gateway Error' });
  }
};

module.exports = { proxyRequest };