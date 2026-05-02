const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { createApi, getApis, getApi, updateApi, deleteApi } = require('../controllers/apiController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

router.use(protect);

const apiValidation = [
  body('name').trim().notEmpty().withMessage('API name is required').isLength({ min: 2, max: 100 }),
  body('baseUrl').trim().notEmpty().withMessage('Base URL is required').isURL({ require_protocol: true }).withMessage('Enter a valid URL'),
  body('description').optional().isLength({ max: 500 }),
];

router.post('/', apiValidation, validate, createApi);
router.get('/', getApis);
router.get('/:id', getApi);
router.put('/:id', apiValidation, validate, updateApi);
router.delete('/:id', deleteApi);

module.exports = router;