const {
  getSatelliteStatus,
  getAvailableLayers,
  getSatelliteObservation
} = require('../services/satelliteService');

/**
 * GET /api/satellite/status
 * Returns operational status and authentication check for satellite providers
 */
exports.getStatus = async (req, res, next) => {
  try {
    const status = await getSatelliteStatus();
    res.json({
      success: true,
      data: status
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/satellite/layers
 * Returns list of verified genuine satellite layers and colormaps
 */
exports.getLayers = async (req, res, next) => {
  try {
    const layers = getAvailableLayers();
    res.json({
      success: true,
      data: layers
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/satellite/observations
 * Query genuine satellite observation and tile metadata for a given location and date
 */
exports.getObservation = async (req, res, next) => {
  try {
    const { city, lat, lng, pollutant, date } = req.query;

    const latitude = lat !== undefined && lat !== '' ? parseFloat(lat) : undefined;
    const longitude = lng !== undefined && lng !== '' ? parseFloat(lng) : undefined;

    // Basic coordinate bounds check if passed
    if (latitude !== undefined && (isNaN(latitude) || latitude < -90 || latitude > 90)) {
      return res.status(400).json({ error: 'Invalid latitude. Must be between -90 and 90.' });
    }
    if (longitude !== undefined && (isNaN(longitude) || longitude < -180 || longitude > 180)) {
      return res.status(400).json({ error: 'Invalid longitude. Must be between -180 and 180.' });
    }

    const observation = await getSatelliteObservation({
      city,
      latitude,
      longitude,
      pollutant,
      date
    });

    res.json({
      success: true,
      data: observation
    });
  } catch (error) {
    next(error);
  }
};
