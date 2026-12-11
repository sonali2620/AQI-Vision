const express = require('express');
const cors = require('cors');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const aqiRoutes = require('./routes/aqiRoutes');
const weatherRoutes = require('./routes/weatherRoutes');
const predictionRoutes = require('./routes/predictionRoutes');
const alertRoutes = require('./routes/alertRoutes');
const sensorRoutes = require('./routes/sensorRoutes');
const satelliteRoutes = require('./routes/satelliteRoutes');

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root health & status
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    service: 'AQI Vision Backend REST API',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/aqi', aqiRoutes);
app.use('/api/weather', weatherRoutes);
app.use('/api/prediction', predictionRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/sensor', sensorRoutes);
app.use('/api/satellite', satelliteRoutes);

// 404 Route Handler
app.use('*', (req, res) => {
  res.status(404).json({ error: `Route ${req.originalUrl} not found.` });
});

// Centralized Error Handling Middleware
app.use(errorHandler);

module.exports = app;
