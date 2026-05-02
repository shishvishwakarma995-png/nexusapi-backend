const express = require('express');
const router = express.Router();
const { getOverview, getTimeseries, getLogs } = require('../controllers/analyticsController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/overview', getOverview);
router.get('/timeseries', getTimeseries);
router.get('/logs', getLogs);

module.exports = router;