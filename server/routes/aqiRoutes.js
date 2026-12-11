const express = require('express');
const router = express.Router();
const aqiController = require('../controllers/aqiController');

router.get('/current', aqiController.getCurrentAQI);
router.get('/zones', aqiController.getAQIZones);
router.get('/history', aqiController.getAQIHistory);
router.get('/cities', aqiController.getSupportedCities);
router.get('/health', aqiController.getHealthGuidance);

module.exports = router;
