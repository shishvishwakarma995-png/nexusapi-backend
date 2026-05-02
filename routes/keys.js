const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { generateKey, getKeys, revokeKey, rotateKey, getKeyStats } = require('../controllers/apiKeyController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');


router.use(protect);

const generateKeyValidation = [
  body('apiId').notEmpty().withMessage('apiId is required').isMongoId().withMessage('Please enter a valid apiId'),
  body('name').trim().notEmpty().withMessage('Key name is required').isLength({ min: 2, max: 100 }),
  body('plan').optional().isIn(['free', 'starter', 'pro', 'enterprise']).withMessage('Please enter a valid plan'),
];

router.post('/generate', generateKeyValidation, validate, generateKey);
router.get('/', getKeys);
router.get('/:id/stats', getKeyStats);
router.patch('/:id/revoke', revokeKey);
router.post('/:id/rotate', rotateKey);
module.exports = router;