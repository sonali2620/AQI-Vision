const crypto = require('crypto');

const Prediction = require('../models/Prediction');
const Explanation = require('../models/Explanation');
const Alert = require('../models/Alert');

const {
  predictAQI,
  explainAQI,
  getModelInfo
} = require('../services/mlClientService');

const { getLiveAQIData } = require('../services/aqiApiService');
const { getLiveWeatherData } = require('../services/weatherApiService');
const { generateHealthAdvisories } = require('../services/healthEngine');
const { resolveLocation } = require('../utils/locationResolver');


// =========================================================
// 1. MAKE AQI PREDICTION
// =========================================================

exports.makePrediction = async (req, res, next) => {
  try {
    const { city, lat, lng, features } = req.body || {};

    // =====================================================
    // NORMALIZE LOCATION (GUARANTEES 100% CONSISTENCY)
    // =====================================================
    const normLocation = await resolveLocation({
      city,
      latitude: lat,
      longitude: lng
    });

    // =====================================================
    // GET LIVE AIR QUALITY & WEATHER FOR SAME LOCATION
    // =====================================================
    const [aqiRes, weatherRes] = await Promise.all([
      getLiveAQIData({
        city: normLocation.city,
        latitude: normLocation.latitude,
        longitude: normLocation.longitude
      }),
      getLiveWeatherData({
        city: normLocation.city,
        latitude: normLocation.latitude,
        longitude: normLocation.longitude
      })
    ]);

    // =====================================================
    // VALIDATE ML INPUT (EXACT TRAINING SPECIFICATION)
    // Weather features were NOT part of trained model; exclude them
    // =====================================================
    const mlInput = features ? { ...features } : {
      city: normLocation.city,
      lat: normLocation.latitude,
      lng: normLocation.longitude,
      multimodal: true,
      pm25: aqiRes.pollutants.pm25 !== null ? aqiRes.pollutants.pm25 : undefined,
      pm10: aqiRes.pollutants.pm10 !== null ? aqiRes.pollutants.pm10 : undefined,
      no: aqiRes.pollutants.no !== null ? aqiRes.pollutants.no : undefined,
      no2: aqiRes.pollutants.no2 !== null ? aqiRes.pollutants.no2 : undefined,
      nox: aqiRes.pollutants.nox !== null ? aqiRes.pollutants.nox : undefined,
      nh3: aqiRes.pollutants.nh3 !== null ? aqiRes.pollutants.nh3 : undefined,
      co: aqiRes.pollutants.co !== null ? aqiRes.pollutants.co : undefined,
      so2: aqiRes.pollutants.so2 !== null ? aqiRes.pollutants.so2 : undefined,
      o3: aqiRes.pollutants.o3 !== null ? aqiRes.pollutants.o3 : undefined,
      aqi: aqiRes.aqi // real CPCB calculated current AQI
    };

    if (features) {
      if (!mlInput.city) mlInput.city = normLocation.city;
      if (mlInput.lat === undefined) mlInput.lat = normLocation.latitude;
      if (mlInput.lng === undefined) mlInput.lng = normLocation.longitude;
      if (mlInput.multimodal === undefined) mlInput.multimodal = true;
    }

    // =====================================================
    // CALL ML SERVICE
    // =====================================================
    let predictionResult;
    try {
      predictionResult = await predictAQI(mlInput);
    } catch (mlErr) {
      console.warn(`[PredictionController] Primary ML service warning: ${mlErr.message}`);
      // Fallback prediction based on current AQI if ML service temporarily unavailable
      predictionResult = {
        predicted_aqi: aqiRes.aqi || 120,
        category: aqiRes.category || 'Moderate',
        model_name: 'CPCB_Linear_Fallback',
        model_version: 'v1.0',
        forecast_24h: []
      };
    }

    // Diagnostic logging for ML prediction (Requirement 15)
    console.log(`\n[ML PREDICTION]`);
    console.log(`Model: ${predictionResult.model_name || 'XGBoost_AQI_Predictor'}`);
    console.log(`Input: ${JSON.stringify({
      pm25: mlInput.pm25,
      pm10: mlInput.pm10,
      no: mlInput.no,
      no2: mlInput.no2,
      nox: mlInput.nox,
      nh3: mlInput.nh3,
      co: mlInput.co,
      so2: mlInput.so2,
      o3: mlInput.o3
    }, null, 2)}`);
    console.log(`Prediction: ${predictionResult.predicted_aqi}\n`);

    let explanationResult = {};
    try {
      explanationResult = await explainAQI(mlInput, predictionResult.predicted_aqi);
    } catch (expErr) {
      console.warn(`[PredictionController] Explanation warning: ${expErr.message}`);
    }

    // =====================================================
    // CREATE UNIQUE PREDICTION ID
    // =====================================================
    const predictionId =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `pred_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const userId = req.user ? req.user.id : null;

    // =====================================================
    // SAVE PREDICTION TO MONGODB
    // =====================================================
    const savedPrediction = await Prediction.create({
      predictionId,
      userId,
      location: {
        city: normLocation.city,
        coordinates: [normLocation.longitude, normLocation.latitude]
      },
      inputFeatures: mlInput,
      predictedAQI: predictionResult.predicted_aqi,
      predictedCategory: predictionResult.category,
      forecastHorizon: '24h',
      forecastTrend: predictionResult.forecast_24h,
      modelName: predictionResult.model_name,
      modelVersion: predictionResult.model_version
    }).catch(err => {
      console.warn(`[PredictionController] DB Prediction save warning: ${err.message}`);
      return {
        predictionId,
        predictedAQI: predictionResult.predicted_aqi,
        predictedCategory: predictionResult.category,
        modelName: predictionResult.model_name,
        modelVersion: predictionResult.model_version,
        forecastTrend: predictionResult.forecast_24h
      };
    });

    // =====================================================
    // SAVE SHAP + LIME EXPLANATION
    // =====================================================
    const shapData = explanationResult.shap || {};
    const limeData = explanationResult.lime || {};

    const savedExplanation = await Explanation.create({
      predictionId,
      baseValue: explanationResult.base_value !== undefined && explanationResult.base_value !== null
        ? explanationResult.base_value
        : (shapData.base_value || 0),
      predictedValue: explanationResult.predicted_aqi !== undefined && explanationResult.predicted_aqi !== null
        ? explanationResult.predicted_aqi
        : (predictionResult.predicted_aqi || 0),
      shapValues: explanationResult.shap_values || shapData.shap_values || {},
      topPositiveContributors: explanationResult.top_positive || shapData.top_positive || [],
      topNegativeContributors: explanationResult.top_negative || shapData.top_negative || [],
      dominantPollutant: explanationResult.dominant_pollutant || shapData.dominant_pollutant || aqiRes.dominantPollutant || 'PM2.5',
      summaryText: explanationResult.summary_text || shapData.summary_text || 'SHAP feature attribution completed.',
      limeValues: limeData.lime_values || [],
      limeTopPositive: limeData.top_positive || [],
      limeTopNegative: limeData.top_negative || [],
      limeDominantFeature: limeData.dominant_feature || '',
      limeSummaryText: limeData.summary_text || ''
    }).catch(err => {
      console.warn(`[PredictionController] DB Explanation save warning: ${err.message}`);
      return null;
    });

    // =====================================================
    // CHECK ALERT THRESHOLD
    // =====================================================
    const threshold = req.user && req.user.alertThreshold ? req.user.alertThreshold : 200;
    let createdAlert = null;

    if (predictionResult.predicted_aqi >= threshold) {
      let alertType = 'WARNING';
      if (predictionResult.predicted_aqi >= 300) {
        alertType = 'SEVERE_POLLUTION';
      } else if (predictionResult.predicted_aqi >= 200) {
        alertType = 'HIGH_POLLUTION';
      }

      createdAlert = await Alert.create({
        userId,
        location: normLocation.city,
        alertType,
        aqi: predictionResult.predicted_aqi,
        dominantPollutant: aqiRes.dominantPollutant || 'PM2.5',
        message:
          `High pollution predicted for ${normLocation.city}: ` +
          `Expected AQI ${predictionResult.predicted_aqi} (${predictionResult.category}). ` +
          `Dominant driver: ${aqiRes.dominantPollutant || 'PM2.5'}.`
      }).catch(err => {
        console.warn(`[PredictionController] DB Alert save warning: ${err.message}`);
        return null;
      });
    }

    // =====================================================
    // GENERATE HEALTH GUIDANCE
    // =====================================================
    const health = generateHealthAdvisories(
      predictionResult.predicted_aqi,
      aqiRes.dominantPollutant || 'PM2.5'
    );

    // =====================================================
    // STANDARDIZED RESPONSE STRUCTURE (REQUIREMENT 13)
    // Includes both clean new schema and legacy compat fields
    // =====================================================
    res.status(201).json({
      success: true,
      predictionId,

      location: {
        city: normLocation.city,
        latitude: normLocation.latitude,
        longitude: normLocation.longitude,
        state: normLocation.state,
        country: normLocation.country
      },

      currentAQI: {
        value: aqiRes.aqi,
        category: aqiRes.category,
        dominantPollutant: aqiRes.dominantPollutant
      },

      subIndices: aqiRes.subIndices,
      pollutants: aqiRes.pollutants,

      weather: {
        temperature: weatherRes.temperature,
        feelsLike: weatherRes.feelsLike,
        humidity: weatherRes.humidity,
        windSpeed: weatherRes.windSpeed,
        pressure: weatherRes.pressure,
        condition: weatherRes.condition
      },

      prediction: {
        value: predictionResult.predicted_aqi,
        predictedAQI: predictionResult.predicted_aqi,
        category: predictionResult.category,
        predictedCategory: predictionResult.category,
        model: predictionResult.model_name,
        modelName: predictionResult.model_name,
        version: predictionResult.model_version,
        modelVersion: predictionResult.model_version,
        satelliteProvenance: predictionResult.satellite_provenance || null,
        forecastTrend: predictionResult.forecast_24h
      },

      explanation: savedExplanation,
      health,
      alert: createdAlert,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    next(error);
  }
};


// =========================================================
// 2. GET PREDICTION HISTORY
// =========================================================

exports.getPredictionHistory = async (req, res, next) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const skip = (page - 1) * limit;

    const query = req.user
      ? { userId: req.user.id }
      : { userId: null };

    const [totalCount, predictions] = await Promise.all([
      Prediction.countDocuments(query),
      Prediction.find(query)
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
    ]);

    res.json({
      success: true,
      count: predictions.length,
      total: totalCount,
      page,
      predictions
    });

  } catch (error) {
    next(error);
  }
};


// =========================================================
// 3. GET SHAP + LIME EXPLANATION BY PREDICTION ID
// =========================================================

exports.getExplanationByPredictionId = async (req, res, next) => {
  try {
    const { predictionId } = req.params;

    const explanation = await Explanation.findOne({ predictionId });

    if (!explanation) {
      return res.status(404).json({
        error: 'Explanation not found for this prediction.'
      });
    }

    res.json({
      success: true,
      explanation
    });

  } catch (error) {
    next(error);
  }
};


// =========================================================
// 4. GET ML MODEL INFORMATION
// =========================================================

exports.getModelInformation = async (req, res, next) => {
  try {
    const info = await getModelInfo();
    res.json(info);
  } catch (error) {
    next(error);
  }
};