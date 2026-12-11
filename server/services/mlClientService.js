const axios = require('axios');
const config = require('../config/config');

const mlClient = axios.create({
  baseURL: config.ML_SERVICE_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' }
});

async function predictAQI(inputFeatures) {
  try {
    const res = await mlClient.post('/predict', inputFeatures);
    if (!res || !res.data) {
      throw new Error('Empty response received from ML prediction service');
    }
    return res.data;
  } catch (error) {
    const detail = error.response ? JSON.stringify(error.response.data) : error.message;
    console.error(`[MLClient] Prediction call failed:`, detail);
    const msg = error.code === 'ECONNREFUSED'
      ? `Cannot connect to ML service at ${config.ML_SERVICE_URL}. Ensure Flask ML service is running on port 8000.`
      : error.code === 'ECONNABORTED'
      ? `ML service request timed out after 10 seconds.`
      : (error.response?.data?.error || error.response?.data?.message || error.message);
    throw new Error(`ML prediction service failed: ${msg}`);
  }
}

async function explainAQI(inputFeatures, predictedAQI) {
  try {
    const res = await mlClient.post('/explain', { ...inputFeatures, predicted_aqi: predictedAQI });
    if (!res || !res.data) {
      throw new Error('Empty response received from ML explainability service');
    }
    return res.data;
  } catch (error) {
    const detail = error.response ? JSON.stringify(error.response.data) : error.message;
    console.error(`[MLClient] Explanation call failed:`, detail);
    const msg = error.code === 'ECONNREFUSED'
      ? `Cannot connect to ML service at ${config.ML_SERVICE_URL}. Ensure Flask ML service is running on port 8000.`
      : error.code === 'ECONNABORTED'
      ? `ML explainability request timed out after 10 seconds.`
      : (error.response?.data?.error || error.response?.data?.message || error.message);
    throw new Error(`ML explainability service failed: ${msg}`);
  }
}

async function getModelInfo() {
  try {
    const res = await mlClient.get('/model-info');
    return res.data;
  } catch (error) {
    console.warn(`[MLClient] Could not fetch model info: ${error.message}`);
    return {
      metadata: {},
      metrics: [],
      active_model: 'XGBoost_AQI_Predictor',
      status: 'Service unreachable'
    };
  }
}

async function getHistoricalDatasetSample(city = 'Delhi', limit = 60) {
  try {
    const res = await mlClient.get('/historical-sample', { params: { city, limit } });
    return res.data;
  } catch (error) {
    console.warn(`[MLClient] Could not fetch historical sample: ${error.message}`);
    return { city, count: 0, records: [] };
  }
}

module.exports = {
  predictAQI,
  explainAQI,
  getModelInfo,
  getHistoricalDatasetSample
};
