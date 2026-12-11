const express = require('express');
const router = express.Router();
const alertController = require('../controllers/alertController');
const { optionalAuth } = require('../middleware/authMiddleware');

router.get('/', optionalAuth, alertController.getAlerts);
router.patch('/:id/read', optionalAuth, alertController.markAlertRead);
router.delete('/:id', optionalAuth, alertController.deleteAlert);

module.exports = router;
