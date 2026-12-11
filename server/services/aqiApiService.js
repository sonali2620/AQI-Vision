const axios = require('axios');
const config = require('../config/config');
const { computeOverallAQI } = require('../utils/aqiCalculator');
const { normalizeOpenMeteoPollutants } = require('../utils/unitConverter');
const { resolveLocation, CITY_DATABASE, geocodeCityName } = require('../utils/locationResolver');

// Backward-compatible alias
const CITY_COORDINATES = CITY_DATABASE;

/**
 * Backward-compatible geocodeCity function
 */
async function geocodeCity(cityName) {
  const norm = await resolveLocation({ city: cityName });
  return {
    name: norm.city,
    lat: norm.latitude,
    lng: norm.longitude,
    state: norm.state,
    country: norm.country
  };
}

/**
 * Fetches real-time air quality data from Open-Meteo Air Quality API
 * Explicitly requests all major pollutants: PM10, PM2.5, CO, NO2, SO2, O3, NH3.
 */
async function fetchOpenMeteoAQI(lat, lng) {
  const url = config.AQI_API_BASE_URL;
  const params = {
    latitude: lat,
    longitude: lng,
    current: 'pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,ammonia',
    hourly: 'pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,ammonia',
    forecast_days: 1
  };

  const response = await axios.get(url, { params, timeout: 8000 });
  const cur = response.data.current || {};

  // Unit conversion & missing data handling layer:
  // - CO is converted from µg/m³ to mg/m³
  // - PM2.5, PM10, NO2, SO2, O3, NH3 are kept in µg/m³
  // - Unavailable values are kept as null (never fabricated as 0)
  const pollutants = normalizeOpenMeteoPollutants(cur);

  // Calculate official CPCB sub-indices and overall AQI
  const calc = computeOverallAQI(pollutants);

  // Parse hourly history if present
  const hourly = [];
  if (response.data.hourly && response.data.hourly.time) {
    const times = response.data.hourly.time.slice(0, 24);
    for (let i = 0; i < times.length; i++) {
      hourly.push({
        time: times[i],
        pm25: response.data.hourly.pm2_5 ? Number(response.data.hourly.pm2_5[i]) : null,
        pm10: response.data.hourly.pm10 ? Number(response.data.hourly.pm10[i]) : null,
        no2: response.data.hourly.nitrogen_dioxide ? Number(response.data.hourly.nitrogen_dioxide[i]) : null,
        nh3: response.data.hourly.ammonia ? Number(response.data.hourly.ammonia[i]) : null
      });
    }
  }

  return {
    aqi: calc.aqi,
    category: calc.category,
    dominantPollutant: calc.dominantPollutant,
    pollutants,
    subIndices: calc.subIndices,
    status: calc.status,
    hourly,
    source: 'AQI_API',
    timestamp: new Date()
  };
}

/**
 * Main service method: retrieves live air quality for the specified location.
 * Resolves location consistently to prevent any mismatch or fallback to Delhi.
 */
async function getLiveAQIData({ city, latitude, longitude }) {
  const normLocation = await resolveLocation({ city, latitude, longitude });

  try {
    const aqiData = await fetchOpenMeteoAQI(normLocation.latitude, normLocation.longitude);

    // Logging requirement for verification (Requirement 15)
    console.log(`\n[LOCATION]`);
    console.log(`city: ${normLocation.city}`);
    console.log(`latitude: ${normLocation.latitude}`);
    console.log(`longitude: ${normLocation.longitude}`);

    console.log(`\n[AIR QUALITY DATA]`);
    console.log(`PM2.5: ${aqiData.pollutants.pm25}`);
    console.log(`PM10: ${aqiData.pollutants.pm10}`);
    console.log(`NO2: ${aqiData.pollutants.no2}`);
    console.log(`SO2: ${aqiData.pollutants.so2}`);
    console.log(`CO: ${aqiData.pollutants.co}`);
    console.log(`O3: ${aqiData.pollutants.o3}`);
    console.log(`NH3: ${aqiData.pollutants.nh3}`);

    console.log(`\n[SUB INDICES]`);
    console.log(`PM2.5: ${aqiData.subIndices.pm25}`);
    console.log(`PM10: ${aqiData.subIndices.pm10}`);
    console.log(`NO2: ${aqiData.subIndices.no2}`);
    console.log(`SO2: ${aqiData.subIndices.so2}`);
    console.log(`CO: ${aqiData.subIndices.co}`);
    console.log(`O3: ${aqiData.subIndices.o3}`);
    console.log(`NH3: ${aqiData.subIndices.nh3}`);

    console.log(`\n[FINAL AQI]`);
    console.log(`AQI: ${aqiData.aqi}`);
    console.log(`Category: ${aqiData.category}`);
    console.log(`Dominant pollutant: ${aqiData.dominantPollutant}\n`);

    return {
      location: {
        city: normLocation.city,
        latitude: normLocation.latitude,
        longitude: normLocation.longitude,
        state: normLocation.state,
        country: normLocation.country,
        coordinates: [normLocation.longitude, normLocation.latitude]
      },
      currentAQI: {
        value: aqiData.aqi,
        category: aqiData.category,
        dominantPollutant: aqiData.dominantPollutant
      },
      ...aqiData
    };
  } catch (error) {
    console.error(`[AQIService] Error fetching real-time air quality for ${normLocation.city}: ${error.message}`);
    throw new Error(`Live air quality data unavailable for ${normLocation.city}: ${error.message}`);
  }
}

/**
 * Computes distance in km between two lat/lng points (flat-earth approximation sufficient for < 200 km).
 */
function approxDistanceKm(lat1, lng1, lat2, lng2) {
  const dLat = (lat2 - lat1) * 111;
  const dLng = (lng2 - lng1) * 111 * Math.cos((lat1 * Math.PI) / 180);
  return Math.sqrt(dLat * dLat + dLng * dLng);
}

/**
 * Fetches live Open-Meteo AQI readings for a 3x3 regional grid around the target location
 * plus any nearby curated cities within 90 km, returning CPCB AQI & color-ready zone data.
 */
async function getSurroundingAQIZones({ city, latitude, longitude }) {
  const normLocation = await resolveLocation({ city, latitude, longitude });
  const baseLat = normLocation.latitude;
  const baseLng = normLocation.longitude;

  // ~13 km grid offsets (0.12 deg) so each point hits distinct atmospheric model cells around the city
  const offset = 0.12;
  const sectorDefs = [
    { id: 'center', label: `${normLocation.city} Center`, dLat: 0, dLng: 0, isCenter: true },
    { id: 'n', label: `${normLocation.city} North`, dLat: offset, dLng: 0, isCenter: false },
    { id: 'ne', label: `${normLocation.city} North-East`, dLat: offset, dLng: offset, isCenter: false },
    { id: 'e', label: `${normLocation.city} East`, dLat: 0, dLng: offset, isCenter: false },
    { id: 'se', label: `${normLocation.city} South-East`, dLat: -offset, dLng: offset, isCenter: false },
    { id: 's', label: `${normLocation.city} South`, dLat: -offset, dLng: 0, isCenter: false },
    { id: 'sw', label: `${normLocation.city} South-West`, dLat: -offset, dLng: -offset, isCenter: false },
    { id: 'w', label: `${normLocation.city} West`, dLat: 0, dLng: -offset, isCenter: false },
    { id: 'nw', label: `${normLocation.city} North-West`, dLat: offset, dLng: -offset, isCenter: false }
  ];

  const points = sectorDefs.map(s => ({
    id: s.id,
    label: s.label,
    latitude: Number((baseLat + s.dLat).toFixed(4)),
    longitude: Number((baseLng + s.dLng).toFixed(4)),
    isCenter: s.isCenter
  }));

  // Include nearby distinct cities from CITY_DATABASE within 90 km (e.g., Thane near Mumbai)
  const seenNames = new Set([normLocation.city.toLowerCase()]);
  for (const item of Object.values(CITY_DATABASE)) {
    const key = item.name.toLowerCase();
    if (seenNames.has(key)) continue;
    const dist = approxDistanceKm(baseLat, baseLng, item.lat, item.lng);
    if (dist > 4 && dist <= 90) {
      seenNames.add(key);
      points.push({
        id: `city-${key}`,
        label: item.name,
        latitude: item.lat,
        longitude: item.lng,
        isCenter: false
      });
    }
  }

  const url = config.AQI_API_BASE_URL;
  const currentFields = 'pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,ammonia';

  const buildZoneFromCurrent = (pt, rawCurrent) => {
    const pollutants = normalizeOpenMeteoPollutants(rawCurrent || {});
    const calc = computeOverallAQI(pollutants);
    return {
      ...pt,
      aqi: calc.aqi,
      category: calc.category,
      dominantPollutant: calc.dominantPollutant,
      pollutants
    };
  };

  let zones = [];
  try {
    // Open-Meteo supports comma-separated multi-location queries in a single request
    const response = await axios.get(url, {
      params: {
        latitude: points.map(p => p.latitude).join(','),
        longitude: points.map(p => p.longitude).join(','),
        current: currentFields
      },
      timeout: 9000
    });

    const payloads = Array.isArray(response.data) ? response.data : [response.data];
    zones = points
      .map((pt, idx) => {
        const item = payloads[idx];
        if (!item || !item.current) return null;
        return buildZoneFromCurrent(pt, item.current);
      })
      .filter(Boolean);
  } catch (batchErr) {
    // Fallback to parallel single-point requests if multi-point endpoint fails
    const settled = await Promise.allSettled(
      points.map(pt =>
        axios.get(url, {
          params: { latitude: pt.latitude, longitude: pt.longitude, current: currentFields },
          timeout: 7000
        })
      )
    );
    zones = points
      .map((pt, idx) => {
        const res = settled[idx];
        if (res.status !== 'fulfilled' || !res.value?.data?.current) return null;
        return buildZoneFromCurrent(pt, res.value.data.current);
      })
      .filter(Boolean);
  }

  return {
    center: {
      city: normLocation.city,
      latitude: baseLat,
      longitude: baseLng
    },
    count: zones.length,
    zones,
    timestamp: new Date().toISOString()
  };
}

module.exports = {
  geocodeCity,
  getLiveAQIData,
  getSurroundingAQIZones,
  fetchOpenMeteoAQI,
  CITY_COORDINATES
};
