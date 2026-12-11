const { getLiveWeatherData } = require('../services/weatherApiService');

exports.getCurrentWeather = async (req, res, next) => {
  try {
    const { city, lat, lng } = req.query;
    const latitude = lat !== undefined ? parseFloat(lat) : undefined;
    const longitude = lng !== undefined ? parseFloat(lng) : undefined;

    const weather = await getLiveWeatherData({ city, latitude, longitude });
    res.json({
      success: true,
      data: weather
    });
  } catch (error) {
    next(error);
  }
};
