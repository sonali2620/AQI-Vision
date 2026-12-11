const express = require('express');
const router = express.Router();
const predictionController = require('../controllers/predictionController');
const { optionalAuth } = require('../middleware/authMiddleware');

router.post('/predict', optionalAuth, predictionController.makePrediction);
router.get('/history', optionalAuth, predictionController.getPredictionHistory);
router.get('/explanation/:predictionId', predictionController.getExplanationByPredictionId);
router.get('/model-info', predictionController.getModelInformation);

module.exports = router;
