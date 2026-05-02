const express = require('express');
const router = express.Router();
const { upgradePlan } = require('../controllers/paymentController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.post('/upgrade', upgradePlan);

module.exports = router;
