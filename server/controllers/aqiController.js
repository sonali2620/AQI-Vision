const AQIRecord = require('../models/AQIRecord');
const { getLiveAQIData, getSurroundingAQIZones, CITY_COORDINATES } = require('../services/aqiApiService');
const { getHistoricalDatasetSample } = require('../services/mlClientService');
const { generateHealthAdvisories } = require('../services/healthEngine');

exports.getCurrentAQI = async (req, res, next) => {
  try {
    const { city, lat, lng } = req.query;
    const latitude = lat !== undefined && lat !== '' ? parseFloat(lat) : undefined;
    const longitude = lng !== undefined && lng !== '' ? parseFloat(lng) : undefined;

    const data = await getLiveAQIData({ city, latitude, longitude });

    // Asynchronously store record in MongoDB with provenance 'AQI_API'
    AQIRecord.create({
      location: data.location,
      aqi: data.aqi || 0,
      category: data.category || 'Good',
      dominantPollutant: data.dominantPollutant || 'PM2.5',
      pollutants: {
        pm25: data.pollutants?.pm25 ?? 0,
        pm10: data.pollutants?.pm10 ?? 0,
        no2: data.pollutants?.no2 ?? 0,
        so2: data.pollutants?.so2 ?? 0,
        co: data.pollutants?.co ?? 0,
        o3: data.pollutants?.o3 ?? 0,
        nh3: data.pollutants?.nh3 ?? 0
      },
      source: 'AQI_API',
      timestamp: data.timestamp
    }).catch(err => console.warn(`[AQIRecord] DB insert warning: ${err.message}`));

    // Attach health advisory snippet
    const health = generateHealthAdvisories(data.aqi, data.dominantPollutant);

    res.json({
      success: true,
      data: {
        ...data,
        health
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.getAQIZones = async (req, res, next) => {
  try {
    const { city, lat, lng } = req.query;
    const latitude = lat !== undefined && lat !== '' ? parseFloat(lat) : undefined;
    const longitude = lng !== undefined && lng !== '' ? parseFloat(lng) : undefined;

    const data = await getSurroundingAQIZones({ city, latitude, longitude });
    res.json({
      success: true,
      data
    });
  } catch (error) {
    next(error);
  }
};

exports.getAQIHistory = async (req, res, next) => {
  try {
    const city = req.query.city || 'Delhi';
    const limit = parseInt(req.query.limit) || 30;

    // First try querying MongoDB for recent live records
    const liveRecords = await AQIRecord.find({
      'location.city': new RegExp(`^${city}$`, 'i')
    })
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();

    if (liveRecords.length >= 10) {
      return res.json({
        city,
        source: 'MONGODB_LIVE',
        count: liveRecords.length,
        records: liveRecords.reverse()
      });
    }

    // Otherwise, fetch historical records from the Kaggle dataset via ML service
    const sample = await getHistoricalDatasetSample(city, limit);
    res.json({
      city,
      source: 'KAGGLE_CPCB_DATASET',
      count: sample.count,
      records: sample.records
    });
  } catch (error) {
    next(error);
  }
};

exports.getSupportedCities = async (req, res) => {
  const seen = new Set();
  const cities = [];

  for (const [key, val] of Object.entries(CITY_COORDINATES)) {
    const name = val.name || (key.charAt(0).toUpperCase() + key.slice(1));
    if (!seen.has(name.toLowerCase())) {
      seen.add(name.toLowerCase());
      cities.push({
        name,
        lat: val.lat,
        lng: val.lng,
        state: val.state,
        country: val.country
      });
    }
  }

  res.json({ count: cities.length, cities });
};

exports.getHealthGuidance = async (req, res) => {
  const aqi = parseFloat(req.query.aqi) || 120;
  const pollutant = req.query.pollutant || 'PM2.5';
  const guidance = generateHealthAdvisories(aqi, pollutant);
  res.json(guidance);
};
