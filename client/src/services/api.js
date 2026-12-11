import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Attach JWT token automatically
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('aqi_vision_token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// ===============================
// BACKEND HEALTH
// ===============================

export const checkBackendHealth = async () =>
  (await api.get('/health')).data;


// ===============================
// AUTHENTICATION
// ===============================

export const registerUser = async (data) =>
  (await api.post('/auth/register', data)).data;

export const loginUser = async (data) =>
  (await api.post('/auth/login', data)).data;

export const fetchMe = async () =>
  (await api.get('/auth/me')).data;

export const updateProfile = async (data) =>
  (await api.put('/auth/profile', data)).data;


// ===============================
// AQI
// ===============================

export const fetchLiveAQI = async (params = {}) =>
  (await api.get('/aqi/current', { params })).data;

export const fetchAQIZones = async (params = {}) =>
  (await api.get('/aqi/zones', { params })).data;

export const fetchSupportedCities = async () =>
  (await api.get('/aqi/cities')).data;

export const fetchAQIHistory = async (params = {}) =>
  (await api.get('/aqi/history', { params })).data;

export const fetchHealthGuidance = async (params = {}) =>
  (await api.get('/aqi/health', { params })).data;


// ===============================
// WEATHER
// ===============================

export const fetchLiveWeather = async (params = {}) =>
  (await api.get('/weather/current', { params })).data;


// ===============================
// PREDICTION + EXPLAINABLE AI
// ===============================

export const submitPrediction = async (data) =>
  (await api.post('/prediction/predict', data)).data;

export const predictAQI = submitPrediction;

export const fetchPredictionHistory = async (params = {}) =>
  (await api.get('/prediction/history', { params })).data;

export const fetchExplanation = async (predictionId) =>
  (await api.get(`/prediction/explanation/${predictionId}`)).data;

export const fetchModelInfo = async () =>
  (await api.get('/prediction/model-info')).data;


// ===============================
// ALERTS
// ===============================

export const fetchAlerts = async () =>
  (await api.get('/alerts')).data;

export const markAlertAsRead = async (id) =>
  (await api.patch(`/alerts/${id}/read`)).data;

export const deleteAlertItem = async (id) =>
  (await api.delete(`/alerts/${id}`)).data;


// ===============================
// FUTURE SENSOR INTEGRATION
// ===============================

export const sendSensorData = async (data) =>
  (await api.post('/sensor/data', data)).data;


// ===============================
// SATELLITE ATMOSPHERIC OBSERVATIONS
// ===============================

export const fetchSatelliteStatus = async () =>
  (await api.get('/satellite/status')).data;

export const fetchSatelliteLayers = async () =>
  (await api.get('/satellite/layers')).data;

export const fetchSatelliteObservation = async (params = {}) =>
  (await api.get('/satellite/observations', { params })).data;


export default api;