const express = require('express');
const router = express.Router();
const satelliteController = require('../controllers/satelliteController');

router.get('/status', satelliteController.getStatus);
router.get('/layers', satelliteController.getLayers);
router.get('/observations', satelliteController.getObservation);

module.exports = router;
