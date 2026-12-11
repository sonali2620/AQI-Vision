const mongoose = require('mongoose');

const aqiRecordSchema = new mongoose.Schema({
  location: {
    city: { type: String, required: true, trim: true, index: true },
    state: { type: String, default: '' },
    country: { type: String, default: 'India' },
    coordinates: {
      type: [Number], // [longitude, latitude]
      index: '2dsphere'
    }
  },
  aqi: {
    type: Number,
    required: true,
    index: true
  },
  category: {
    type: String,
    enum: ['Good', 'Satisfactory', 'Moderate', 'Poor', 'Very Poor', 'Severe'],
    required: true
  },
  dominantPollutant: {
    type: String,
    default: 'PM2.5'
  },
  pollutants: {
    pm25: { type: Number, default: 0 },
    pm10: { type: Number, default: 0 },
    no2: { type: Number, default: 0 },
    so2: { type: Number, default: 0 },
    co: { type: Number, default: 0 },
    o3: { type: Number, default: 0 },
    nh3: { type: Number, default: 0 },
    no: { type: Number, default: 0 },
    nox: { type: Number, default: 0 }
  },
  weather: {
    temperature: { type: Number, default: 0 },
    humidity: { type: Number, default: 0 },
    windSpeed: { type: Number, default: 0 },
    pressure: { type: Number, default: 0 },
    weatherCode: { type: Number, default: 0 }
  },
  source: {
    type: String,
    enum: ['KAGGLE', 'AQI_API', 'WEATHER_API', 'SENSOR'],
    required: true,
    default: 'AQI_API',
    index: true
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  }
});

module.exports = mongoose.model('AQIRecord', aqiRecordSchema);
