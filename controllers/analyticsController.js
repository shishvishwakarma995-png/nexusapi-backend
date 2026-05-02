const UsageLog = require('../models/UsageLog');
const ApiKey = require('../models/ApiKey');
const mongoose = require('mongoose');

// GET /api/analytics/overview
const getOverview = async (req, res) => {
  try {
    const userId = req.user.id;
    const userObjectId = new mongoose.Types.ObjectId(userId);
    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const [totalRequests, totalRequestsToday, totalErrors, activeKeys, avgLatencyResult] =
      await Promise.all([
        UsageLog.countDocuments({ userId: userObjectId }),
        UsageLog.countDocuments({ userId: userObjectId, timestamp: { $gte: last24h } }),
        UsageLog.countDocuments({ userId: userObjectId, statusCode: { $gte: 400 } }),
        ApiKey.countDocuments({ userId, status: 'active' }),
        UsageLog.aggregate([
          { $match: { userId: userObjectId } },
          { $group: { _id: null, avgLatency: { $avg: '$latency' } } },
        ]),
      ]);

    const avgLatency = avgLatencyResult[0]?.avgLatency || 0;
    const successRate =
      totalRequests > 0
        ? (((totalRequests - totalErrors) / totalRequests) * 100).toFixed(1)
        : 100;

    res.status(200).json({
      success: true,
      data: {
        totalRequests,
        totalRequestsToday,
        totalErrors,
        successRate: parseFloat(successRate),
        avgLatency: Math.round(avgLatency),
        activeKeys,
      },
    });
  } catch (error) {
    console.error('Analytics overview error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// GET /api/analytics/timeseries
const getTimeseries = async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);
    const hours = parseInt(req.query.hours) || 24;
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);

    const data = await UsageLog.aggregate([
      { $match: { userId, timestamp: { $gte: since } } },
      {
        $group: {
          _id: {
            year: { $year: '$timestamp' },
            month: { $month: '$timestamp' },
            day: { $dayOfMonth: '$timestamp' },
            hour: { $hour: '$timestamp' },
          },
          requests: { $sum: 1 },
          errors: { $sum: { $cond: [{ $gte: ['$statusCode', 400] }, 1, 0] } },
          avgLatency: { $avg: '$latency' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1, '_id.hour': 1 } },
    ]);

    const formatted = data.map((d) => ({
      time: `${String(d._id.hour).padStart(2, '0')}:00`,
      requests: d.requests,
      errors: d.errors,
      latency: Math.round(d.avgLatency),
    }));

    res.status(200).json({ success: true, data: { timeseries: formatted } });
  } catch (error) {
    console.error('Timeseries error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// GET /api/analytics/logs
const getLogs = async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const filter = { userId };
    if (req.query.apiKeyId) filter.apiKeyId = new mongoose.Types.ObjectId(req.query.apiKeyId);
    if (req.query.status === 'errors') filter.statusCode = { $gte: 400 };
    if (req.query.status === 'success') filter.statusCode = { $lt: 400 };

    const [logs, total] = await Promise.all([
      UsageLog.find(filter)
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limit)
        .populate('apiKeyId', 'name keyPrefix plan')
        .select('-__v'),
      UsageLog.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: { logs, total, page, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error('Get logs error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = { getOverview, getTimeseries, getLogs };