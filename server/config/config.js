require('dotenv').config();

module.exports = {
  PORT: process.env.PORT || 5000,
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/aqi_vision',
  JWT_SECRET: process.env.JWT_SECRET || 'aqi_vision_super_secret_jwt_key_2026_academic',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  ML_SERVICE_URL: process.env.ML_SERVICE_URL || 'http://localhost:8000',
  AQI_API_KEY: process.env.AQI_API_KEY || '',
  AQI_API_BASE_URL: process.env.AQI_API_BASE_URL || 'https://air-quality-api.open-meteo.com/v1/air-quality',
  WEATHER_API_KEY: process.env.WEATHER_API_KEY || '',
  WEATHER_API_BASE_URL: process.env.WEATHER_API_BASE_URL || 'https://api.open-meteo.com/v1/forecast',
  GEOCODING_API_BASE_URL: process.env.GEOCODING_API_BASE_URL || 'https://geocoding-api.open-meteo.com/v1/search'
};
