/**
 * Validation Unit Tests for CPCB AQI Calculation Engine
 *
 * Tests:
 * 1. Concentrations exactly at breakpoints
 * 2. Concentrations between two breakpoints
 * 3. Concentrations at category boundaries
 * 4. Very low concentrations (e.g. 0)
 * 5. High concentrations (> max breakpoint)
 * 6. Missing pollutants (null / undefined)
 * 7. Multiple pollutants calculation
 * 8. Dominant pollutant selection (MAX sub-index)
 * 9. Insufficient pollutant data handling
 */

const assert = require('assert');
const {
  calculateSubIndex,
  getAQICategory,
  computeOverallAQI
} = require('../utils/aqiCalculator');

let totalTests = 0;
let passedTests = 0;

function test(name, fn) {
  totalTests++;
  try {
    fn();
    passedTests++;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
    throw err;
  }
}

console.log('--- Running CPCB AQI Engine Unit Tests ---');

// 1. Concentration exactly at breakpoints
test('PM2.5 exactly at breakpoint 30 gives sub-index 50', () => {
  const res = calculateSubIndex('pm25', 30);
  assert.strictEqual(res, 50);
});

test('PM2.5 exactly at breakpoint 60 gives sub-index 100', () => {
  const res = calculateSubIndex('pm25', 60);
  assert.strictEqual(res, 100);
});

test('PM10 exactly at breakpoint 50 gives sub-index 50', () => {
  const res = calculateSubIndex('pm10', 50);
  assert.strictEqual(res, 50);
});

test('PM10 exactly at breakpoint 100 gives sub-index 100', () => {
  const res = calculateSubIndex('pm10', 100);
  assert.strictEqual(res, 100);
});

test('CO exactly at breakpoint 1.0 mg/m3 gives sub-index 50', () => {
  const res = calculateSubIndex('co', 1.0);
  assert.strictEqual(res, 50);
});

test('CO exactly at breakpoint 2.0 mg/m3 gives sub-index 100', () => {
  const res = calculateSubIndex('co', 2.0);
  assert.strictEqual(res, 100);
});

test('NO2 exactly at breakpoint 40 gives sub-index 50', () => {
  const res = calculateSubIndex('no2', 40);
  assert.strictEqual(res, 50);
});

test('NH3 exactly at breakpoint 200 gives sub-index 50', () => {
  const res = calculateSubIndex('nh3', 200);
  assert.strictEqual(res, 50);
});

// 2. Concentrations between two breakpoints
test('PM2.5 at 45 (midpoint of 30-60) interpolates correctly to 76', () => {
  // [(100 - 51) / (60 - 30)] * (45 - 30) + 51 = 1.6333 * 15 + 51 = 24.5 + 51 = 75.5 -> 76
  const res = calculateSubIndex('pm25', 45);
  assert.strictEqual(res, 76);
});

test('PM10 at 75 (midpoint of 50-100) interpolates correctly to 76', () => {
  // [(100 - 51) / (100 - 50)] * (75 - 50) + 51 = 0.98 * 25 + 51 = 24.5 + 51 = 75.5 -> 76
  const res = calculateSubIndex('pm10', 75);
  assert.strictEqual(res, 76);
});

test('O3 at 75 (midpoint of 50-100) interpolates correctly to 76', () => {
  const res = calculateSubIndex('o3', 75);
  assert.strictEqual(res, 76);
});

test('CO at 1.5 (midpoint of 1.0-2.0) interpolates correctly to 76', () => {
  const res = calculateSubIndex('co', 1.5);
  assert.strictEqual(res, 76);
});

// 3. Concentrations at category boundaries
test('getAQICategory maps boundaries correctly', () => {
  assert.strictEqual(getAQICategory(0), 'Good');
  assert.strictEqual(getAQICategory(50), 'Good');
  assert.strictEqual(getAQICategory(51), 'Satisfactory');
  assert.strictEqual(getAQICategory(100), 'Satisfactory');
  assert.strictEqual(getAQICategory(101), 'Moderate');
  assert.strictEqual(getAQICategory(200), 'Moderate');
  assert.strictEqual(getAQICategory(201), 'Poor');
  assert.strictEqual(getAQICategory(300), 'Poor');
  assert.strictEqual(getAQICategory(301), 'Very Poor');
  assert.strictEqual(getAQICategory(400), 'Very Poor');
  assert.strictEqual(getAQICategory(401), 'Severe');
  assert.strictEqual(getAQICategory(500), 'Severe');
});

// 4. Very low concentration
test('Very low concentration (0) yields 0', () => {
  assert.strictEqual(calculateSubIndex('pm25', 0), 0);
  assert.strictEqual(calculateSubIndex('pm10', 0), 0);
  assert.strictEqual(calculateSubIndex('co', 0), 0);
});

// 5. High concentration exceeding max breakpoint
test('High concentration (> 500 for PM2.5) caps at 500', () => {
  assert.strictEqual(calculateSubIndex('pm25', 650), 500);
  assert.strictEqual(calculateSubIndex('pm10', 850), 500);
});

// 6. Missing pollutant handling
test('calculateSubIndex returns null for missing or invalid values', () => {
  assert.strictEqual(calculateSubIndex('pm25', null), null);
  assert.strictEqual(calculateSubIndex('pm25', undefined), null);
  assert.strictEqual(calculateSubIndex('pm25', -5), null);
});

// 7. Multiple pollutants calculation and dominant pollutant selection
test('Dominant pollutant is correctly chosen as MAX sub-index', () => {
  // PM2.5 = 45 -> sub-index 76
  // PM10 = 175 -> sub-index 151
  // NO2 = 25 -> sub-index 31
  // SO2 = 15 -> sub-index 19
  // CO = 0.5 -> sub-index 25
  // O3 = 30 -> sub-index 30
  // NH3 = null -> excluded
  const result = computeOverallAQI({
    pm25: 45,
    pm10: 175,
    no2: 25,
    so2: 15,
    co: 0.5,
    o3: 30,
    nh3: null
  });

  assert.strictEqual(result.status, 'success');
  assert.strictEqual(result.dominantPollutant, 'PM10');
  assert.strictEqual(result.aqi, 151);
  assert.strictEqual(result.category, 'Moderate');
  assert.strictEqual(result.subIndices.pm10, 151);
  assert.strictEqual(result.subIndices.pm25, 76);
  assert.strictEqual(result.subIndices.nh3, undefined);
});

test('Dominant pollutant switches when PM2.5 is highest', () => {
  const result = computeOverallAQI({
    pm25: 110, // sub-index 267 (Poor)
    pm10: 80,  // sub-index 80 (Satisfactory)
    no2: 30,
    so2: 20,
    co: 0.8,
    o3: 40,
    nh3: 50
  });

  assert.strictEqual(result.dominantPollutant, 'PM2.5');
  assert.strictEqual(result.aqi, 267);
  assert.strictEqual(result.category, 'Poor');
});

// 8. Insufficient data handling
test('computeOverallAQI returns insufficient_pollutant_data when all values are null', () => {
  const result = computeOverallAQI({
    pm25: null,
    pm10: null,
    no2: null,
    so2: null,
    co: null,
    o3: null,
    nh3: null
  });

  assert.strictEqual(result.status, 'insufficient_pollutant_data');
  assert.strictEqual(result.aqi, null);
  assert.strictEqual(result.category, 'Unavailable');
  assert.strictEqual(result.dominantPollutant, null);
});

console.log(`\nAll ${passedTests}/${totalTests} unit tests passed successfully!`);
