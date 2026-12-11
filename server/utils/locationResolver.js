const axios = require('axios');
const config = require('../config/config');

/**
 * Curated coordinates for Indian cities and top global hubs.
 * Exact coordinates avoid geocoding latency and API discrepancies.
 */
const CITY_DATABASE = {
  'delhi': { name: 'Delhi', lat: 28.6139, lng: 77.2090, state: 'Delhi', country: 'India' },
  'new delhi': { name: 'Delhi', lat: 28.6139, lng: 77.2090, state: 'Delhi', country: 'India' },
  'mumbai': { name: 'Mumbai', lat: 19.0760, lng: 72.8777, state: 'Maharashtra', country: 'India' },
  'bombay': { name: 'Mumbai', lat: 19.0760, lng: 72.8777, state: 'Maharashtra', country: 'India' },
  'pune': { name: 'Pune', lat: 18.5204, lng: 73.8567, state: 'Maharashtra', country: 'India' },
  'poona': { name: 'Pune', lat: 18.5204, lng: 73.8567, state: 'Maharashtra', country: 'India' },
  'bengaluru': { name: 'Bengaluru', lat: 12.9716, lng: 77.5946, state: 'Karnataka', country: 'India' },
  'bangalore': { name: 'Bengaluru', lat: 12.9716, lng: 77.5946, state: 'Karnataka', country: 'India' },
  'kolhapur': { name: 'Kolhapur', lat: 16.6956, lng: 74.2317, state: 'Maharashtra', country: 'India' },
  'ichalkaranji': { name: 'Ichalkaranji', lat: 16.6917, lng: 74.4608, state: 'Maharashtra', country: 'India' },
  'chennai': { name: 'Chennai', lat: 13.0827, lng: 80.2707, state: 'Tamil Nadu', country: 'India' },
  'kolkata': { name: 'Kolkata', lat: 22.5726, lng: 88.3639, state: 'West Bengal', country: 'India' },
  'hyderabad': { name: 'Hyderabad', lat: 17.3850, lng: 78.4867, state: 'Telangana', country: 'India' },
  'ahmedabad': { name: 'Ahmedabad', lat: 23.0225, lng: 72.5714, state: 'Gujarat', country: 'India' },
  'nagpur': { name: 'Nagpur', lat: 21.1458, lng: 79.0882, state: 'Maharashtra', country: 'India' },
  'nashik': { name: 'Nashik', lat: 19.9975, lng: 73.7898, state: 'Maharashtra', country: 'India' },
  'thane': { name: 'Thane', lat: 19.2183, lng: 72.9781, state: 'Maharashtra', country: 'India' },
  'aurangabad': { name: 'Aurangabad', lat: 19.8762, lng: 75.3433, state: 'Maharashtra', country: 'India' },
  'jaipur': { name: 'Jaipur', lat: 26.9124, lng: 75.7873, state: 'Rajasthan', country: 'India' },
  'lucknow': { name: 'Lucknow', lat: 26.8467, lng: 80.9462, state: 'Uttar Pradesh', country: 'India' },
  'patna': { name: 'Patna', lat: 25.5941, lng: 85.1376, state: 'Bihar', country: 'India' },
  'amritsar': { name: 'Amritsar', lat: 31.6340, lng: 74.8723, state: 'Punjab', country: 'India' },
  'bhopal': { name: 'Bhopal', lat: 23.2599, lng: 77.4126, state: 'Madhya Pradesh', country: 'India' },
  'chandigarh': { name: 'Chandigarh', lat: 30.7333, lng: 76.7794, state: 'Chandigarh', country: 'India' },
  'new york': { name: 'New York', lat: 40.7128, lng: -74.0060, state: 'New York', country: 'USA' },
  'london': { name: 'London', lat: 51.5074, lng: -0.1278, state: 'England', country: 'UK' }
};

/**
 * Finds the nearest known city within ~25 km for coordinate inputs.
 */
function findNearestCity(lat, lng, maxDistanceKm = 30) {
  let nearest = null;
  let minDistance = Infinity;

  for (const item of Object.values(CITY_DATABASE)) {
    // Approximate Euclidean distance in km (1 deg ~ 111 km)
    const dLat = (item.lat - lat) * 111;
    const dLng = (item.lng - lng) * 111 * Math.cos((lat * Math.PI) / 180);
    const dist = Math.sqrt(dLat * dLat + dLng * dLng);

    if (dist < minDistance && dist <= maxDistanceKm) {
      minDistance = dist;
      nearest = item;
    }
  }

  return nearest;
}

/**
 * Dynamic Geocoding lookup via Open-Meteo Geocoding API
 */
async function geocodeCityName(cityName) {
  const norm = cityName.trim().toLowerCase();
  if (CITY_DATABASE[norm]) {
    return { ...CITY_DATABASE[norm] };
  }

  try {
    const res = await axios.get(config.GEOCODING_API_BASE_URL, {
      params: { name: cityName.trim(), count: 1, language: 'en', format: 'json' },
      timeout: 6000
    });

    if (res.data && res.data.results && res.data.results.length > 0) {
      const item = res.data.results[0];
      return {
        name: item.name,
        lat: Number(item.latitude.toFixed(4)),
        lng: Number(item.longitude.toFixed(4)),
        state: item.admin1 || '',
        country: item.country || 'India'
      };
    }
  } catch (err) {
    console.warn(`[LocationResolver] Geocoding lookup failed for "${cityName}": ${err.message}`);
  }

  return null;
}

/**
 * Creates one normalized location object:
 * {
 *   city: string,
 *   latitude: number,
 *   longitude: number,
 *   state: string,
 *   country: string
 * }
 *
 * Guarantees:
 * - Selected city coordinates are used.
 * - Never silently falls back to Delhi if another location was requested.
 * - GPS latitude/longitude are preserved.
 */
async function resolveLocation({ city, latitude, longitude }) {
  const hasLat = latitude !== undefined && latitude !== null && !isNaN(Number(latitude));
  const hasLng = longitude !== undefined && longitude !== null && !isNaN(Number(longitude));
  const cleanCity = typeof city === 'string' && city.trim().length > 0 ? city.trim() : null;

  // Case 1: Both coordinates are provided (e.g. GPS or explicit selection)
  if (hasLat && hasLng) {
    const lat = Number(Number(latitude).toFixed(4));
    const lng = Number(Number(longitude).toFixed(4));

    // If city name was passed and is not generic "Current Location" or "Detected Location", use it
    if (cleanCity && !cleanCity.toLowerCase().includes('location')) {
      const norm = cleanCity.toLowerCase();
      const dbEntry = CITY_DATABASE[norm];
      if (dbEntry) {
        // Sanity check: Ensure passed coordinates are not severely mismatched (e.g. stale default coordinates from an old profile)
        const dLat = Math.abs(dbEntry.lat - lat) * 111;
        const dLng = Math.abs(dbEntry.lng - lng) * 111 * Math.cos((lat * Math.PI) / 180);
        const dist = Math.sqrt(dLat * dLat + dLng * dLng);
        // If distance > 80 km from the known city center, use the true city coordinates
        const useLat = dist > 80 ? dbEntry.lat : lat;
        const useLng = dist > 80 ? dbEntry.lng : lng;
        return {
          city: dbEntry.name,
          latitude: useLat,
          longitude: useLng,
          state: dbEntry.state,
          country: dbEntry.country
        };
      }
      return {
        city: cleanCity,
        latitude: lat,
        longitude: lng,
        state: '',
        country: 'India'
      };
    }

    // Otherwise, check if coords match a known city nearby
    const nearest = findNearestCity(lat, lng);
    if (nearest) {
      return {
        city: nearest.name,
        latitude: lat,
        longitude: lng,
        state: nearest.state,
        country: nearest.country
      };
    }

    // Pure GPS coordinates with no nearby city match
    return {
      city: cleanCity || `${lat}°N, ${lng}°E`,
      latitude: lat,
      longitude: lng,
      state: '',
      country: 'India'
    };
  }

  // Case 2: Only city name is provided
  if (cleanCity) {
    const norm = cleanCity.toLowerCase();
    if (CITY_DATABASE[norm]) {
      const entry = CITY_DATABASE[norm];
      return {
        city: entry.name,
        latitude: entry.lat,
        longitude: entry.lng,
        state: entry.state,
        country: entry.country
      };
    }

    // Attempt external geocoding for unlisted city
    const geocoded = await geocodeCityName(cleanCity);
    if (geocoded) {
      return {
        city: geocoded.name,
        latitude: geocoded.lat,
        longitude: geocoded.lng,
        state: geocoded.state,
        country: geocoded.country
      };
    }

    // Geocoding failed, but DO NOT fallback to Delhi!
    throw new Error(`Location not found: Unable to resolve coordinates for city "${cleanCity}".`);
  }

  // Case 3: Completely empty request - explicit fallback to default
  const defaultCity = CITY_DATABASE['delhi'];
  return {
    city: defaultCity.name,
    latitude: defaultCity.lat,
    longitude: defaultCity.lng,
    state: defaultCity.state,
    country: defaultCity.country
  };
}

module.exports = {
  CITY_DATABASE,
  resolveLocation,
  geocodeCityName
};
