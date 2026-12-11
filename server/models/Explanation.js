const mongoose = require('mongoose');

const explanationSchema = new mongoose.Schema({
  predictionId: {
    type: String,
    required: true,
    index: true
  },
  baseValue: {
    type: Number,
    required: true
  },
  predictedValue: {
    type: Number,
    required: true
  },
  shapValues: {
    type: Map,
    of: Number
  },
  topPositiveContributors: [
    {
      feature: String,
      label: String,
      impact: Number,
      actual_value: Number
    }
  ],
  topNegativeContributors: [
    {
      feature: String,
      label: String,
      impact: Number,
      actual_value: Number
    }
  ],
  dominantPollutant: {
    type: String,
    default: 'PM2.5'
  },
  summaryText: {
    type: String,
    required: true
  },
  limeValues: [
    {
      feature: String,
      rule: String,
      value: Number
    }
  ],
  limeTopPositive: [
    {
      feature: String,
      rule: String,
      value: Number
    }
  ],
  limeTopNegative: [
    {
      feature: String,
      rule: String,
      value: Number
    }
  ],
  limeDominantFeature: {
    type: String,
    default: ''
  },
  limeSummaryText: {
    type: String,
    default: ''
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Explanation', explanationSchema);
