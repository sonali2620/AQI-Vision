const express = require('express');
const router = express.Router();
const sensorController = require('../controllers/sensorController');

// Future sensor hardware endpoint
router.post('/data', sensorController.receiveSensorData);

module.exports = router;
