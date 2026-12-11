const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';
const CITIES = ['Mumbai', 'Delhi', 'Pune', 'Bengaluru', 'Kolhapur', 'Ichalkaranji'];

async function verifyAllCities() {
  console.log('========================================================');
  console.log('MULTI-CITY VERIFICATION TEST');
  console.log('========================================================\n');

  const results = [];

  for (const city of CITIES) {
    console.log(`>>> Testing City: ${city}`);
    try {
      // 1. Fetch Live AQI
      const aqiRes = await axios.get(`${BASE_URL}/aqi/current`, { params: { city } });
      const aqiData = aqiRes.data.data;

      // 2. Fetch Live Weather
      const weatherRes = await axios.get(`${BASE_URL}/weather/current`, { params: { city } });
      const weatherData = weatherRes.data.data;

      // 3. Make ML Prediction
      const predRes = await axios.post(`${BASE_URL}/prediction/predict`, { city });
      const predData = predRes.data;

      const record = {
        city,
        resolvedCityAQI: aqiData.location.city,
        resolvedCityWeather: weatherData.location.city,
        resolvedCityPred: predData.location.city,
        coordinates: [aqiData.location.latitude, aqiData.location.longitude],
        weatherCoordinates: [weatherData.location.latitude, weatherData.location.longitude],
        aqi: aqiData.aqi,
        category: aqiData.category,
        dominantPollutant: aqiData.dominantPollutant,
        pm25: aqiData.pollutants.pm25,
        pm10: aqiData.pollutants.pm10,
        no2: aqiData.pollutants.no2,
        co: aqiData.pollutants.co,
        o3: aqiData.pollutants.o3,
        nh3: aqiData.pollutants.nh3,
        temperature: weatherData.temperature,
        humidity: weatherData.humidity,
        windSpeed: weatherData.windSpeed,
        predictedAQI: predData.prediction.value || predData.prediction.predictedAQI,
        modelName: predData.prediction.model || predData.prediction.modelName
      };

      results.push(record);

      console.log(`  ✓ Location Match: AQI=${record.resolvedCityAQI}, Weather=${record.resolvedCityWeather}, Pred=${record.resolvedCityPred}`);
      console.log(`  ✓ Coordinates: Lat=${record.coordinates[0]}, Lng=${record.coordinates[1]}`);
      console.log(`  ✓ Weather: Temp=${record.temperature}°C, Humidity=${record.humidity}%, Wind=${record.windSpeed} km/h`);
      console.log(`  ✓ Pollutants: PM2.5=${record.pm25}, PM10=${record.pm10}, NO2=${record.no2}, CO=${record.co}, O3=${record.o3}, NH3=${record.nh3}`);
      console.log(`  ✓ Calculated Current AQI: ${record.aqi} (${record.category}) | Dominant: ${record.dominantPollutant}`);
      console.log(`  ✓ AI Predicted AQI: ${record.predictedAQI} | Model: ${record.modelName}\n`);
    } catch (err) {
      console.error(`  ✗ Error testing ${city}: ${err.message}`);
      if (err.response) console.error(err.response.data);
      throw err;
    }
  }

  console.log('========================================================');
  console.log('VERIFYING CROSS-CITY DIFFERENTIATION');
  console.log('========================================================');

  // Verify coordinates are unique
  const coordSet = new Set(results.map(r => `${r.coordinates[0]},${r.coordinates[1]}`));
  console.log(`Unique Coordinate pairs: ${coordSet.size}/${results.length} (Expected: ${results.length})`);
  if (coordSet.size !== results.length) {
    throw new Error('Duplicate coordinates detected across cities!');
  }

  // Verify weather values change across cities
  const tempSet = new Set(results.map(r => r.temperature));
  console.log(`Unique Temperature values: ${tempSet.size}/${results.length}`);
  if (tempSet.size < 2) {
    throw new Error('Temperature is identical across all cities!');
  }

  // Verify AQI values are not all identical hardcoded constants
  const aqiSet = new Set(results.map(r => r.aqi));
  console.log(`Unique AQI values: ${aqiSet.size}/${results.length}`);
  if (aqiSet.size < 2) {
    throw new Error('AQI is identical across all cities! Possible hardcoded/stale bug.');
  }

  // Verify location names match exactly between AQI, Weather, and Prediction
  for (const r of results) {
    if (r.resolvedCityAQI !== r.city || r.resolvedCityWeather !== r.city || r.resolvedCityPred !== r.city) {
      throw new Error(`Location mismatch in city ${r.city}: AQI=${r.resolvedCityAQI}, Weather=${r.resolvedCityWeather}, Pred=${r.resolvedCityPred}`);
    }
  }

  console.log('\n>>> SUCCESS! All 6 cities tested and fully differentiated with 100% location consistency.');
}

verifyAllCities().catch(err => {
  console.error('Verification failed:', err.message);
  process.exit(1);
});
