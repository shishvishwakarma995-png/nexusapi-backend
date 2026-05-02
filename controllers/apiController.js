const Api = require('../models/Api');
const ApiKey = require('../models/ApiKey');
// POST /api/apis
const createApi = async (req, res) => {
  try {
    const { name, description, baseUrl, tags } = req.body;
    const api = await Api.create({
      userId: req.user.id,
      name,
      description,
      baseUrl,
      tags: tags || [],
    });

    res.status(201).json({
      success: true,
      message: 'API created successfully!',
      data: { api },
    });
  } catch (error) {
    console.error('Create API error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
// GET /api/apis
const getApis = async (req, res) => {
  try {
    const apis = await Api.find({
      userId: req.user.id,
      status: { $ne: 'deleted' },
    }).sort({ createdAt: -1 });
    const apisWithKeyCount = await Promise.all(
      apis.map(async (api) => {
        const keyCount = await ApiKey.countDocuments({ apiId: api._id, status: 'active' });
        return { ...api.toObject(), activeKeyCount: keyCount };
      })
    );

    res.status(200).json({
      success: true,
      data: { apis: apisWithKeyCount, total: apis.length },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
// GET /api/apis/:id
const getApi = async (req, res) => {
  try {
    const api = await Api.findOne({
      _id: req.params.id,
      userId: req.user.id,
      status: { $ne: 'deleted' },
    });
    if (!api) {
      return res.status(404).json({
        success: false,
        message: 'API not found or does not belong to you',
      });
    }

    res.status(200).json({ success: true, data: { api } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
// PUT /api/apis/:id
const updateApi = async (req, res) => {
  try {
    const { name, description, baseUrl, tags, status } = req.body;
    const api = await Api.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id, status: { $ne: 'deleted' } },
      { name, description, baseUrl, tags, status },
      { new: true, runValidators: true }
    );

    if (!api) {
      return res.status(404).json({ success: false, message: 'API not found' });
    }

    res.status(200).json({
      success: true,
      message: 'API updated successfully!',
      data: { api },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
// DELETE /api/apis/:id
const deleteApi = async (req, res) => {
  try {
    const api = await Api.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { status: 'deleted' },
      { new: true }
    );
    if (!api) {
      return res.status(404).json({ success: false, message: 'API not found' });
    }

    // Revoke all associated keys
    await ApiKey.updateMany(
      { apiId: req.params.id, status: 'active' },
      { status: 'revoked', revokedAt: new Date(), revokedReason: 'API deleted' }
    );

    res.status(200).json({
      success: true,
      message: 'API deleted and all associated keys revoked',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
module.exports = { createApi, getApis, getApi, updateApi, deleteApi };