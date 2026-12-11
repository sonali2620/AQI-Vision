const axios = require('axios');
const config = require('../config/config');
const { resolveLocation } = require('../utils/locationResolver');

const WEATHER_CODE_DESCRIPTIONS = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Slight snow',
  80: 'Rain showers',
  95: 'Thunderstorm'
};

/**
 * Retrieves real-time weather data for the specified location.
 * Resolves location consistently to guarantee matching city and coordinates.
 */
async function getLiveWeatherData({ city, latitude, longitude }) {
  const normLocation = await resolveLocation({ city, latitude, longitude });

  try {
    const response = await axios.get(config.WEATHER_API_BASE_URL, {
      params: {
        latitude: normLocation.latitude,
        longitude: normLocation.longitude,
        current: 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,wind_speed_10m,wind_direction_10m,surface_pressure,weather_code',
        hourly: 'temperature_2m,relative_humidity_2m,wind_speed_10m',
        timezone: 'auto',
        forecast_days: 1
      },
      timeout: 8000
    });

    const cur = response.data.current || {};
    const code = cur.weather_code || 0;

    return {
      location: {
        city: normLocation.city,
        latitude: normLocation.latitude,
        longitude: normLocation.longitude,
        state: normLocation.state,
        country: normLocation.country,
        coordinates: [normLocation.longitude, normLocation.latitude]
      },
      temperature: cur.temperature_2m !== undefined ? Number(cur.temperature_2m) : null,
      feelsLike: cur.apparent_temperature !== undefined ? Number(cur.apparent_temperature) : null,
      humidity: cur.relative_humidity_2m !== undefined ? Number(cur.relative_humidity_2m) : null,
      windSpeed: cur.wind_speed_10m !== undefined ? Number(cur.wind_speed_10m) : null,
      windDirection: cur.wind_direction_10m !== undefined ? Number(cur.wind_direction_10m) : null,
      pressure: cur.surface_pressure !== undefined ? Number(cur.surface_pressure) : null,
      precipitation: cur.precipitation !== undefined ? Number(cur.precipitation) : 0,
      weatherCode: code,
      condition: WEATHER_CODE_DESCRIPTIONS[code] || 'Clear sky',
      source: 'WEATHER_API',
      timezone: response.data.timezone || 'auto',
      observationTime: cur.time || null,
      timestamp: cur.time ? new Date(cur.time) : new Date()
    };
  } catch (error) {
    console.error(`[WeatherService] Error fetching weather for ${normLocation.city}: ${error.message}`);
    throw new Error(`Live weather data unavailable for ${normLocation.city}: ${error.message}`);
  }
}

module.exports = {
  getLiveWeatherData
};
