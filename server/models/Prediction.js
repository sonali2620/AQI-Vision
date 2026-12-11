const mongoose = require('mongoose');

const predictionSchema = new mongoose.Schema({
  predictionId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  location: {
    city: { type: String, required: true },
    coordinates: [Number]
  },
  inputFeatures: {
    type: Map,
    of: Number
  },
  predictedAQI: {
    type: Number,
    required: true
  },
  predictedCategory: {
    type: String,
    required: true
  },
  forecastHorizon: {
    type: String,
    default: '24h'
  },
  forecastTrend: [
    {
      step: Number,
      hour_offset: String,
      predicted_aqi: Number,
      category: String
    }
  ],
  modelName: {
    type: String,
    required: true
  },
  modelVersion: {
    type: String,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  }
});

module.exports = mongoose.model('Prediction', predictionSchema);
