const AQIRecord = require('../models/AQIRecord');
const { computeOverallAQI } = require('../utils/aqiCalculator');

/**
 * Future Sensor Ingestion Endpoint: POST /api/sensor/data
 * Designed to accept telemetry from Arduino, ESP32, or IoT hardware nodes.
 * Enters the identical normalization pipeline and stores with source="SENSOR".
 */
exports.receiveSensorData = async (req, res, next) => {
  try {
    const { deviceId, location, pollutants, weather, timestamp } = req.body;

    if (!deviceId) {
      return res.status(400).json({ error: 'Sensor deviceId is required.' });
    }

    const lat = location && location.lat !== undefined ? Number(location.lat) : 0;
    const lng = location && location.lng !== undefined ? Number(location.lng) : 0;
    const cityName = (location && location.city) ? location.city : `Sensor_${deviceId}`;

    // Normalize pollutant measurements
    const normalizedPollutants = {
      pm25: Number(pollutants?.pm25 || 0),
      pm10: Number(pollutants?.pm10 || 0),
      no2: Number(pollutants?.no2 || 0),
      so2: Number(pollutants?.so2 || 0),
      co: Number(pollutants?.co || 0),
      o3: Number(pollutants?.o3 || 0),
      nh3: Number(pollutants?.nh3 || 0)
    };

    // Calculate AQI using standard CPCB formula
    const calc = computeOverallAQI(normalizedPollutants);

    const record = await AQIRecord.create({
      location: {
        city: cityName,
        state: location?.state || '',
        country: location?.country || 'India',
        coordinates: [lng, lat]
      },
      aqi: calc.aqi,
      category: calc.category,
      dominantPollutant: calc.dominantPollutant,
      pollutants: normalizedPollutants,
      weather: {
        temperature: Number(weather?.temperature || 25),
        humidity: Number(weather?.humidity || 50),
        windSpeed: Number(weather?.windSpeed || 0)
      },
      source: 'SENSOR',
      timestamp: timestamp ? new Date(timestamp) : new Date()
    });

    res.status(201).json({
      success: true,
      message: 'Sensor telemetry successfully received and normalized into multimodal pipeline.',
      deviceId,
      provenance: 'SENSOR',
      aqi: calc.aqi,
      category: calc.category,
      recordId: record._id
    });
  } catch (error) {
    next(error);
  }
};
