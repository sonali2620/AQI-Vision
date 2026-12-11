/**
 * Centralized Unit Conversion & Normalization Layer
 *
 * Open-Meteo Air Quality API provides:
 * - pm2_5: µg/m³            -> CPCB requires µg/m³  -> 1:1 conversion
 * - pm10: µg/m³             -> CPCB requires µg/m³  -> 1:1 conversion
 * - nitrogen_dioxide (NO2): µg/m³ -> CPCB requires µg/m³ -> 1:1 conversion
 * - sulphur_dioxide (SO2): µg/m³  -> CPCB requires µg/m³ -> 1:1 conversion
 * - carbon_monoxide (CO): µg/m³   -> CPCB requires mg/m³ -> divide by 1000.0
 * - ozone (O3): µg/m³       -> CPCB requires µg/m³  -> 1:1 conversion
 * - ammonia (NH3): µg/m³     -> CPCB requires µg/m³  -> 1:1 conversion
 *
 * Rules:
 * - If an API value is null, undefined, or invalid (< 0): KEEP AS null.
 * - Do NOT replace with 0.
 * - Do NOT fabricate values (e.g. no fake NO or NOx multipliers).
 */

/**
 * Validates whether a value is a valid numeric pollutant measurement
 */
function isValidConcentration(val) {
  if (val === null || val === undefined || val === '') return false;
  const num = Number(val);
  return !isNaN(num) && isFinite(num) && num >= 0;
}

/**
 * Normalizes Open-Meteo current air quality payload into CPCB calculation units
 *
 * @param {Object} rawCurrent Open-Meteo current reading object
 * @returns {Object} Pollutants in CPCB units
 */
function normalizeOpenMeteoPollutants(rawCurrent = {}) {
  const parseVal = (val, divisor = 1) => {
    if (!isValidConcentration(val)) return null;
    return Number((Number(val) / divisor).toFixed(2));
  };

  return {
    pm25: parseVal(rawCurrent.pm2_5),
    pm10: parseVal(rawCurrent.pm10),
    no2: parseVal(rawCurrent.nitrogen_dioxide),
    so2: parseVal(rawCurrent.sulphur_dioxide),
    // Open-Meteo provides CO in µg/m³, CPCB breakpoint table is in mg/m³
    co: parseVal(rawCurrent.carbon_monoxide, 1000.0),
    o3: parseVal(rawCurrent.ozone),
    nh3: parseVal(rawCurrent.ammonia),
    // Retain optional gases only if explicitly available; otherwise null
    no: isValidConcentration(rawCurrent.nitrogen_monoxide) ? parseVal(rawCurrent.nitrogen_monoxide) : null,
    nox: isValidConcentration(rawCurrent.nitrogen_oxides) ? parseVal(rawCurrent.nitrogen_oxides) : null
  };
}

module.exports = {
  isValidConcentration,
  normalizeOpenMeteoPollutants
};
