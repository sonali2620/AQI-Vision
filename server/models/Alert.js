const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  location: {
    type: String,
    required: true
  },
  alertType: {
    type: String,
    enum: ['WARNING', 'HIGH_POLLUTION', 'SEVERE_POLLUTION'],
    default: 'WARNING'
  },
  aqi: {
    type: Number,
    required: true
  },
  dominantPollutant: {
    type: String,
    default: 'PM2.5'
  },
  message: {
    type: String,
    required: true
  },
  isRead: {
    type: Boolean,
    default: false
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  }
});

module.exports = mongoose.model('Alert', alertSchema);
