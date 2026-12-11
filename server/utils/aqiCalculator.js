/**
 * Official CPCB (Central Pollution Control Board, India) AQI Calculation Engine
 *
 * Linear Interpolation Formula:
 * Ip = [(I_hi - I_lo) / (BP_hi - BP_lo)] * (Cp - BP_lo) + I_lo
 *
 * Where:
 * Cp   = pollutant concentration
 * BPLo = lower concentration breakpoint
 * BPHi = upper concentration breakpoint
 * ILo  = lower AQI breakpoint
 * IHi  = upper AQI breakpoint
 *
 * Overall AQI = MAX(all valid pollutant sub-indices)
 * Dominant Pollutant = Pollutant with MAX sub-index
 */

const BREAKPOINTS = {
  // PM2.5 (24-hr avg, µg/m³)
  pm25: [
    { blo: 0,   bhi: 30,  ilo: 0,   ihi: 50 },
    { blo: 30,  bhi: 60,  ilo: 51,  ihi: 100 },
    { blo: 60,  bhi: 90,  ilo: 101, ihi: 200 },
    { blo: 90,  bhi: 120, ilo: 201, ihi: 300 },
    { blo: 120, bhi: 250, ilo: 301, ihi: 400 },
    { blo: 250, bhi: 500, ilo: 401, ihi: 500 }
  ],
  // PM10 (24-hr avg, µg/m³)
  pm10: [
    { blo: 0,   bhi: 50,  ilo: 0,   ihi: 50 },
    { blo: 50,  bhi: 100, ilo: 51,  ihi: 100 },
    { blo: 100, bhi: 250, ilo: 101, ihi: 200 },
    { blo: 250, bhi: 350, ilo: 201, ihi: 300 },
    { blo: 350, bhi: 430, ilo: 301, ihi: 400 },
    { blo: 430, bhi: 600, ilo: 401, ihi: 500 }
  ],
  // NO2 (24-hr avg, µg/m³)
  no2: [
    { blo: 0,   bhi: 40,  ilo: 0,   ihi: 50 },
    { blo: 40,  bhi: 80,  ilo: 51,  ihi: 100 },
    { blo: 80,  bhi: 180, ilo: 101, ihi: 200 },
    { blo: 180, bhi: 280, ilo: 201, ihi: 300 },
    { blo: 280, bhi: 400, ilo: 301, ihi: 400 },
    { blo: 400, bhi: 800, ilo: 401, ihi: 500 }
  ],
  // SO2 (24-hr avg, µg/m³)
  so2: [
    { blo: 0,   bhi: 40,  ilo: 0,   ihi: 50 },
    { blo: 40,  bhi: 80,  ilo: 51,  ihi: 100 },
    { blo: 80,  bhi: 380, ilo: 101, ihi: 200 },
    { blo: 380, bhi: 800, ilo: 201, ihi: 300 },
    { blo: 800, bhi: 1600,ilo: 301, ihi: 400 },
    { blo: 1600,bhi: 2500,ilo: 401, ihi: 500 }
  ],
  // CO (8-hr avg, mg/m³)
  co: [
    { blo: 0,   bhi: 1.0, ilo: 0,   ihi: 50 },
    { blo: 1.0, bhi: 2.0, ilo: 51,  ihi: 100 },
    { blo: 2.0, bhi: 10.0,ilo: 101, ihi: 200 },
    { blo: 10.0,bhi: 17.0,ilo: 201, ihi: 300 },
    { blo: 17.0,bhi: 34.0,ilo: 301, ihi: 400 },
    { blo: 34.0,bhi: 50.0,ilo: 401, ihi: 500 }
  ],
  // O3 (8-hr avg, µg/m³)
  o3: [
    { blo: 0,   bhi: 50,  ilo: 0,   ihi: 50 },
    { blo: 50,  bhi: 100, ilo: 51,  ihi: 100 },
    { blo: 100, bhi: 168, ilo: 101, ihi: 200 },
    { blo: 168, bhi: 208, ilo: 201, ihi: 300 },
    { blo: 208, bhi: 748, ilo: 301, ihi: 400 },
    { blo: 748, bhi: 1000,ilo: 401, ihi: 500 }
  ],
  // NH3 (24-hr avg, µg/m³)
  nh3: [
    { blo: 0,   bhi: 200, ilo: 0,   ihi: 50 },
    { blo: 200, bhi: 400, ilo: 51,  ihi: 100 },
    { blo: 400, bhi: 800, ilo: 101, ihi: 200 },
    { blo: 800, bhi: 1200,ilo: 201, ihi: 300 },
    { blo: 1200,bhi: 1800,ilo: 301, ihi: 400 },
    { blo: 1800,bhi: 2400,ilo: 401, ihi: 500 }
  ]
};

const POLLUTANT_DISPLAY_NAMES = {
  pm25: 'PM2.5',
  pm10: 'PM10',
  no2: 'NO2',
  so2: 'SO2',
  co: 'CO',
  o3: 'Ozone',
  nh3: 'NH3'
};

/**
 * Calculates sub-index for an individual pollutant using CPCB breakpoints.
 * Returns null if concentration is undefined, null, or negative.
 */
function calculateSubIndex(pollutant, concentration) {
  const table = BREAKPOINTS[pollutant.toLowerCase()];
  if (!table || concentration === undefined || concentration === null || isNaN(Number(concentration))) {
    return null;
  }

  const cp = Number(concentration);
  if (cp < 0) return null;

  // Find matching breakpoint interval
  for (let i = 0; i < table.length; i++) {
    const bp = table[i];
    // Include blo on first interval; for subsequent intervals, match (blo, bhi] or [blo, bhi]
    const inRange = i === 0 ? (cp >= bp.blo && cp <= bp.bhi) : (cp >= bp.blo && cp <= bp.bhi);
    if (inRange) {
      const index = ((bp.ihi - bp.ilo) / (bp.bhi - bp.blo)) * (cp - bp.blo) + bp.ilo;
      return Math.round(index);
    }
  }

  // Beyond maximum breakpoint -> Severe cap at 500
  const last = table[table.length - 1];
  if (cp > last.bhi) {
    return 500;
  }

  return 0;
}

/**
 * Maps numeric AQI to CPCB AQI Category
 */
function getAQICategory(aqi) {
  if (aqi === null || aqi === undefined || isNaN(Number(aqi))) {
    return 'Unavailable';
  }
  const val = Number(aqi);
  if (val <= 50) return 'Good';
  if (val <= 100) return 'Satisfactory';
  if (val <= 200) return 'Moderate';
  if (val <= 300) return 'Poor';
  if (val <= 400) return 'Very Poor';
  return 'Severe';
}

// Backward-compatible alias
const getCategoryFromAQI = getAQICategory;

/**
 * Computes Overall AQI and dominant pollutant from given pollutant concentrations.
 *
 * Rules:
 * - Pollutants with null/undefined values are excluded.
 * - Overall AQI = MAX(valid sub-indices).
 * - Dominant pollutant = pollutant with max sub-index.
 * - If no valid pollutant sub-indices exist:
 *   returns { aqi: null, status: 'insufficient_pollutant_data' }
 */
function computeOverallAQI(pollutants = {}) {
  const subIndices = {};
  let maxSubIndex = -1;
  let dominantKey = null;

  for (const [key, displayName] of Object.entries(POLLUTANT_DISPLAY_NAMES)) {
    const conc = pollutants[key];
    if (conc !== undefined && conc !== null && !isNaN(Number(conc))) {
      const subIndex = calculateSubIndex(key, conc);
      if (subIndex !== null) {
        subIndices[key] = subIndex;
        if (subIndex > maxSubIndex) {
          maxSubIndex = subIndex;
          dominantKey = key;
        }
      }
    }
  }

  // Check if at least one pollutant sub-index was computed
  if (maxSubIndex < 0 || !dominantKey) {
    return {
      aqi: null,
      category: 'Unavailable',
      dominantPollutant: null,
      subIndices: {},
      status: 'insufficient_pollutant_data'
    };
  }

  return {
    aqi: maxSubIndex,
    category: getAQICategory(maxSubIndex),
    dominantPollutant: POLLUTANT_DISPLAY_NAMES[dominantKey] || dominantKey.toUpperCase(),
    subIndices,
    status: 'success'
  };
}

module.exports = {
  BREAKPOINTS,
  POLLUTANT_DISPLAY_NAMES,
  calculateSubIndex,
  getAQICategory,
  getCategoryFromAQI,
  computeOverallAQI
};
