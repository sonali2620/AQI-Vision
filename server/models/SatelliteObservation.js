const mongoose = require('mongoose');

/**
 * SatelliteObservation Schema
 * Stores genuine atmospheric satellite observations (tropospheric column densities,
 * aerosol indices, and optical depths) distinctly from ground-station AQI records.
 *
 * Physical units are preserved (e.g., mol/m² for column densities, dimensionless for AAI).
 * No fabricated or simulated numbers are ever stored.
 */
const satelliteObservationSchema = new mongoose.Schema({
  location: {
    city: { type: String, required: true, index: true },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true }
  },
  pollutant: {
    type: String,
    enum: ['NO2', 'AER_AI', 'CO', 'SO2', 'AOD', 'TRUE_COLOR'],
    required: true,
    index: true
  },
  layerId: {
    type: String,
    required: true
  },
  provider: {
    type: String,
    enum: ['ESA_COPERNICUS', 'NASA_GIBS', 'GOOGLE_EARTH_ENGINE'],
    required: true
  },
  platform: {
    type: String,
    default: 'Sentinel-5P'
  },
  sensor: {
    type: String,
    default: 'TROPOMI'
  },
  spatialResolution: {
    type: String,
    default: '0.01 deg (~1.1 km)'
  },
  columnDensity: {
    type: Number,
    default: null // null when obscured by clouds or below QA validity threshold
  },
  unit: {
    type: String,
    required: true
  },
  qaScore: {
    type: Number,
    default: null
  },
  cloudFraction: {
    type: Number,
    default: null
  },
  observationDate: {
    type: Date,
    required: true,
    index: true
  },
  dataQualityStatus: {
    type: String,
    enum: ['VALID', 'CLOUD_OBSCURED', 'LOW_QUALITY', 'NO_DATA_AVAILABLE'],
    default: 'VALID'
  },
  tileUrlTemplate: {
    type: String,
    default: ''
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 60 * 60 * 24 * 30 // TTL: cache for 30 days
  }
});

satelliteObservationSchema.index({ 'location.city': 1, pollutant: 1, observationDate: -1 });

module.exports = mongoose.model('SatelliteObservation', satelliteObservationSchema);
