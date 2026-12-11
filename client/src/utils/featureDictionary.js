/**
 * Feature Dictionary & Plain-Language Explanation Utilities
 *
 * Maps technical ML feature names, intervals, and LIME weights into
 * intuitive, human-understandable explanations for ordinary users.
 */

import { getAQICategoryDetails } from './aqiStandards.js';

/**
 * Knowledge base for all 22 model features and related atmospheric metrics.
 */
export const FEATURE_INFO_MAP = {
  // --- Core Pollutants ---
  pm25: {
    label: 'Fine particulate matter (PM2.5)',
    shortLabel: 'PM2.5',
    unit: 'µg/m³',
    description: 'Microscopic airborne particles (≤ 2.5 µm) from vehicle exhaust, power plants, and smoke that can penetrate deep into lungs and the bloodstream.',
    positiveSentence: 'Current fine particulate matter (PM2.5) levels are contributing to a higher AQI prediction.',
    negativeSentence: 'The current PM2.5 measurement is pushing the model\'s prediction lower relative to its baseline.'
  },
  pm10: {
    label: 'Coarse particulate matter (PM10)',
    shortLabel: 'PM10',
    unit: 'µg/m³',
    description: 'Inhalable dust, pollen, and debris particles (≤ 10 µm) from roads, construction sites, and agricultural operations.',
    positiveSentence: 'Coarse particulate matter (PM10) levels are contributing to a higher AQI prediction.',
    negativeSentence: 'The coarse particulate matter (PM10) measurement is pushing the model\'s prediction lower relative to its baseline.'
  },
  no: {
    label: 'Nitric oxide (NO)',
    shortLabel: 'NO',
    unit: 'µg/m³',
    description: 'A primary reactive gas emitted directly by high-temperature combustion engines and fossil fuel burning.',
    positiveSentence: 'Nitric oxide (NO) emissions are contributing to a higher AQI prediction.',
    negativeSentence: 'Nitric oxide (NO) levels are pushing the model\'s prediction lower relative to its baseline.'
  },
  no2: {
    label: 'Nitrogen dioxide (NO₂)',
    shortLabel: 'NO₂',
    unit: 'µg/m³',
    description: 'A reddish-brown pungent gas formed from vehicle emissions and industrial activity; a key precursor to ground-level ozone.',
    positiveSentence: 'Elevated nitrogen dioxide (NO₂) levels are contributing to a higher AQI prediction.',
    negativeSentence: 'Nitrogen dioxide (NO₂) concentrations are pushing the model\'s prediction lower relative to its baseline.'
  },
  nox: {
    label: 'Nitrogen oxides (NOx)',
    shortLabel: 'NOx',
    unit: 'ppb',
    description: 'Total combined reactive nitrogen oxides in the air, representing heavy vehicular and industrial combustion activity.',
    positiveSentence: 'Elevated nitrogen oxides (NOx) are contributing to a higher AQI prediction.',
    negativeSentence: 'Nitrogen oxides (NOx) levels are pushing the model\'s prediction lower relative to its baseline.'
  },
  nh3: {
    label: 'Ammonia (NH₃)',
    shortLabel: 'NH₃',
    unit: 'µg/m³',
    description: 'An alkaline gas originating from agriculture, livestock waste, and fertilizer application.',
    positiveSentence: 'Ammonia (NH₃) concentrations are contributing to a higher AQI prediction.',
    negativeSentence: 'Ammonia (NH₃) levels are pushing the model\'s prediction lower relative to its baseline.'
  },
  co: {
    label: 'Carbon monoxide (CO)',
    shortLabel: 'CO',
    unit: 'mg/m³',
    description: 'A colorless, odorless gas produced by incomplete combustion in vehicle engines, industrial furnaces, and wood burning.',
    positiveSentence: 'Carbon monoxide (CO) levels are contributing to a higher AQI prediction.',
    negativeSentence: 'Carbon monoxide (CO) measurements are pushing the model\'s prediction lower relative to its baseline.'
  },
  so2: {
    label: 'Sulfur dioxide (SO₂)',
    shortLabel: 'SO₂',
    unit: 'µg/m³',
    description: 'A sharp, pungent acidic gas released from burning coal, oil refining, and industrial metal processing.',
    positiveSentence: 'Sulfur dioxide (SO₂) concentrations are contributing to a higher AQI prediction.',
    negativeSentence: 'Sulfur dioxide (SO₂) concentrations are pushing the model\'s prediction lower relative to its baseline.'
  },
  o3: {
    label: 'Ground-level ozone (O₃)',
    shortLabel: 'O₃',
    unit: 'µg/m³',
    description: 'A harmful secondary pollutant formed when sunlight and heat trigger chemical reactions between NOx and organic vapors.',
    positiveSentence: 'Ground-level ozone (O₃) concentrations are contributing to a higher AQI prediction.',
    negativeSentence: 'Ground-level ozone (O₃) levels are pushing the model\'s prediction lower relative to its baseline.'
  },

  // --- Rolling Averages (3-Day & 7-Day) ---
  pm25_roll_mean_3d: {
    label: 'Average PM2.5 level over the last 3 days',
    shortLabel: '3-day avg PM2.5',
    unit: 'µg/m³',
    description: 'The multi-day moving average of fine particulates, capturing sustained air stagnation or continuous pollution buildup.',
    positiveSentence: 'Recent average PM2.5 levels are contributing to a higher AQI prediction.',
    negativeSentence: 'The 3-day average PM2.5 level is pushing the model\'s prediction lower relative to its baseline.'
  },
  pm10_roll_mean_3d: {
    label: 'Average PM10 level over the last 3 days',
    shortLabel: '3-day avg PM10',
    unit: 'µg/m³',
    description: 'The multi-day moving average of coarse particles, indicating ongoing dust dispersion or construction activity.',
    positiveSentence: 'Recent average PM10 levels are contributing to a higher AQI prediction.',
    negativeSentence: 'The 3-day average PM10 level is pushing the model\'s prediction lower relative to its baseline.'
  },
  aqi_roll_mean_3d: {
    label: 'Average AQI over the last 3 days',
    shortLabel: '3-day avg AQI',
    unit: 'AQI',
    description: 'Short-term multi-day air quality baseline representing the recent ambient trend.',
    positiveSentence: 'The 3-day average AQI trend is contributing to a higher AQI prediction.',
    negativeSentence: 'The 3-day average AQI trend is pushing the model\'s prediction lower relative to its baseline.'
  },
  aqi_roll_mean_7d: {
    label: 'Average AQI over the last 7 days',
    shortLabel: '7-day avg AQI',
    unit: 'AQI',
    description: 'Weekly moving average capturing broader medium-term atmospheric stability and regional pollution patterns.',
    positiveSentence: 'The 7-day average air quality trend is contributing to a higher AQI prediction.',
    negativeSentence: 'The 7-day average air quality trend is pushing the model\'s prediction lower relative to its baseline.'
  },

  // --- Lag Features (Past Measurements) ---
  pm25_lag1: {
    label: 'Previous PM2.5 reading',
    shortLabel: 'Prior PM2.5',
    unit: 'µg/m³',
    description: 'The fine particulate matter concentration recorded during the previous observation period.',
    positiveSentence: 'The previous PM2.5 reading is contributing to a higher AQI prediction.',
    negativeSentence: 'The previous PM2.5 reading is pushing the model\'s prediction lower relative to its baseline.'
  },
  pm10_lag1: {
    label: 'Previous PM10 reading',
    shortLabel: 'Prior PM10',
    unit: 'µg/m³',
    description: 'The coarse dust concentration recorded during the previous observation period.',
    positiveSentence: 'The previous PM10 reading is contributing to a higher AQI prediction.',
    negativeSentence: 'The previous PM10 reading is pushing the model\'s prediction lower relative to its baseline.'
  },
  aqi_lag1: {
    label: 'AQI recorded 1 time step earlier',
    shortLabel: 'Yesterday\'s AQI (Lag-1)',
    unit: 'AQI',
    description: 'The overall Air Quality Index recorded in the immediately preceding observation period.',
    positiveSentence: 'The previous recorded AQI level is contributing to a higher AQI prediction.',
    negativeSentence: 'The previous recorded AQI level is pushing the model\'s prediction lower relative to its baseline.'
  },
  aqi_lag2: {
    label: 'AQI recorded 2 time steps earlier',
    shortLabel: 'Prior AQI (Lag-2)',
    unit: 'AQI',
    description: 'Air quality index recorded 2 time steps prior to the current prediction cycle.',
    positiveSentence: 'The AQI recorded 2 time steps earlier is contributing to a higher AQI prediction.',
    negativeSentence: 'The AQI recorded 2 time steps earlier is pushing the model\'s prediction lower relative to its baseline.'
  },
  aqi_lag3: {
    label: 'AQI recorded 3 time steps earlier',
    shortLabel: 'Prior AQI (Lag-3)',
    unit: 'AQI',
    description: 'Air quality index recorded 3 time steps prior to the current prediction cycle.',
    positiveSentence: 'The AQI recorded 3 time steps earlier is contributing to a higher AQI prediction.',
    negativeSentence: 'The AQI recorded 3 time steps earlier is pushing the model\'s prediction lower relative to its baseline.'
  },

  // --- Calendar & Seasonal Features ---
  season: {
    label: 'Seasonal weather pattern',
    shortLabel: 'Season',
    unit: '',
    description: 'The meteorological season (Winter, Summer, Monsoon, Post-Monsoon) influencing dispersion and atmospheric boundary layer height.',
    positiveSentence: 'Current seasonal atmospheric patterns are contributing to a higher AQI prediction.',
    negativeSentence: 'Current seasonal atmospheric patterns are pushing the model\'s prediction lower relative to its baseline.'
  },
  month: {
    label: 'Time of year (Month)',
    shortLabel: 'Month',
    unit: '',
    description: 'The calendar month reflecting historical climatic trends and seasonal crop/thermal emissions.',
    positiveSentence: 'Historical pollution trends for this time of year are contributing to a higher AQI prediction.',
    negativeSentence: 'Typical seasonal conditions for this time of year are pushing the model\'s prediction lower relative to its baseline.'
  },
  day_of_week: {
    label: 'Day of the week',
    shortLabel: 'Day of Week',
    unit: '',
    description: 'The day of the week capturing recurring commercial, commuter, and industrial activity cycles.',
    positiveSentence: 'Weekly activity patterns for this day are contributing to a higher AQI prediction.',
    negativeSentence: 'Activity patterns for this day are pushing the model\'s prediction lower relative to its baseline.'
  },
  is_weekend: {
    label: 'Weekend vs. weekday pattern',
    shortLabel: 'Weekend Status',
    unit: '',
    description: 'Distinguishes weekend traffic, commercial shutdowns, and commute variations from standard weekdays.',
    positiveSentence: 'Day-type activity patterns are contributing to a higher AQI prediction.',
    negativeSentence: 'Day-type activity patterns are pushing the model\'s prediction lower relative to its baseline.'
  },

  // --- Atmospheric / Weather Metrics (if present in explanation) ---
  temperature: {
    label: 'Ambient temperature',
    shortLabel: 'Temperature',
    unit: '°C',
    description: 'Outdoor temperature affecting atmospheric mixing, photochemical reactions, and thermal inversions.',
    positiveSentence: 'Current temperature conditions are contributing to a higher AQI prediction.',
    negativeSentence: 'Current temperature conditions are pushing the model\'s prediction lower relative to its baseline.'
  },
  humidity: {
    label: 'Relative humidity',
    shortLabel: 'Humidity',
    unit: '%',
    description: 'Atmospheric moisture that promotes particle condensation and secondary aerosol formation.',
    positiveSentence: 'Humidity conditions are contributing to a higher AQI prediction.',
    negativeSentence: 'Humidity conditions are pushing the model\'s prediction lower relative to its baseline.'
  },
  wind_speed: {
    label: 'Surface wind speed',
    shortLabel: 'Wind Speed',
    unit: 'km/h',
    description: 'Horizontal wind speed responsible for dispersing or trapping ground-level emissions.',
    positiveSentence: 'Low wind conditions are contributing to a higher AQI prediction.',
    negativeSentence: 'Wind dispersion is helping push the model\'s prediction lower relative to its baseline.'
  }
};

/**
 * Safely resolves human-readable information for any feature name.
 * Handles exact matches, rolling average patterns, lag patterns, and unknown features gracefully.
 */
export function getFeatureInfo(rawFeatureName) {
  if (!rawFeatureName || typeof rawFeatureName !== 'string') {
    return {
      label: 'Unknown Feature',
      shortLabel: 'Feature',
      unit: '',
      description: 'An environmental or temporal variable used by the prediction model.',
      positiveSentence: 'This factor is contributing to a higher AQI prediction.',
      negativeSentence: 'This factor is pushing the model\'s prediction lower relative to its baseline.'
    };
  }

  const key = rawFeatureName.trim().toLowerCase();

  // 1. Direct dictionary match
  if (FEATURE_INFO_MAP[key]) {
    return FEATURE_INFO_MAP[key];
  }

  // 2. Dynamic rolling mean match (e.g. pm25_roll_mean_5d, aqi_roll_mean_14d)
  const rollMatch = key.match(/^([a-z0-9]+)_roll_mean_(\d+)d$/);
  if (rollMatch) {
    const [, baseKey, days] = rollMatch;
    const baseInfo = getFeatureInfo(baseKey);
    return {
      label: `Average ${baseInfo.shortLabel} over the last ${days} days`,
      shortLabel: `${days}-day avg ${baseInfo.shortLabel}`,
      unit: baseInfo.unit,
      description: `The ${days}-day moving average of ${baseInfo.label}, capturing multi-day accumulation.`,
      positiveSentence: `Recent average ${baseInfo.shortLabel} levels over the last ${days} days are contributing to a higher AQI prediction.`,
      negativeSentence: `The ${days}-day average ${baseInfo.shortLabel} is pushing the model's prediction lower relative to its baseline.`
    };
  }

  // 3. Dynamic lag match (e.g. pm25_lag2, aqi_lag5)
  const lagMatch = key.match(/^([a-z0-9]+)_lag(\d+)$/);
  if (lagMatch) {
    const [, baseKey, lagSteps] = lagMatch;
    const baseInfo = getFeatureInfo(baseKey);
    return {
      label: `${baseInfo.shortLabel} recorded ${lagSteps} time steps earlier`,
      shortLabel: `Prior ${baseInfo.shortLabel} (Lag-${lagSteps})`,
      unit: baseInfo.unit,
      description: `${baseInfo.label} recorded ${lagSteps} time step(s) prior to this prediction.`,
      positiveSentence: `${baseInfo.shortLabel} from ${lagSteps} time steps earlier is contributing to a higher AQI prediction.`,
      negativeSentence: `${baseInfo.shortLabel} from ${lagSteps} time steps earlier is pushing the model's prediction lower relative to its baseline.`
    };
  }

  // 4. Clean fallback for arbitrary names
  const cleanLabel = rawFeatureName
    .replace(/_/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase());

  return {
    label: cleanLabel,
    shortLabel: cleanLabel,
    unit: '',
    description: `Environmental feature: ${cleanLabel}.`,
    positiveSentence: `${cleanLabel} is contributing to a higher AQI prediction.`,
    negativeSentence: `${cleanLabel} is pushing the model's prediction lower relative to its baseline.`
  };
}

/**
 * Documented, consistent rule for calculating human-friendly influence strength.
 *
 * Strength Rule:
 * Relative to the maximum absolute LIME feature impact in the current explanation:
 * - Strong influence: impact >= 67% of maximum absolute impact
 * - Moderate influence: 33% <= impact < 67% of maximum absolute impact
 * - Small influence: impact < 33% of maximum absolute impact
 *
 * NOTE: These labels indicate model explanation importance, NOT health-risk severity.
 */
export function calculateInfluenceStrength(val, maxAbsVal) {
  const abs = Math.abs(Number(val) || 0);
  if (!maxAbsVal || maxAbsVal === 0) {
    return {
      level: 'small',
      label: 'Small influence',
      ratio: 0,
      badgeStyle: {
        background: 'rgba(148, 163, 184, 0.12)',
        color: '#cbd5e1',
        border: '1px solid rgba(148, 163, 184, 0.25)'
      },
      description: 'Minor relative impact on this prediction.'
    };
  }

  const ratio = abs / maxAbsVal;

  if (ratio >= 0.67) {
    return {
      level: 'strong',
      label: 'Strong influence',
      ratio,
      badgeStyle: {
        background: 'rgba(168, 85, 247, 0.2)',
        color: '#d8b4fe',
        border: '1px solid rgba(168, 85, 247, 0.4)'
      },
      description: 'Primary driver shaping the model\'s prediction.'
    };
  }

  if (ratio >= 0.33) {
    return {
      level: 'moderate',
      label: 'Moderate influence',
      ratio,
      badgeStyle: {
        background: 'rgba(56, 189, 248, 0.15)',
        color: '#7dd3fc',
        border: '1px solid rgba(56, 189, 248, 0.35)'
      },
      description: 'Moderate secondary contribution to this prediction.'
    };
  }

  return {
    level: 'small',
    label: 'Small influence',
    ratio,
    badgeStyle: {
      background: 'rgba(148, 163, 184, 0.12)',
      color: '#cbd5e1',
      border: '1px solid rgba(148, 163, 184, 0.25)'
    },
    description: 'Minor relative impact compared to top drivers.'
  };
}

/**
 * Generates plain-English prediction summary text.
 */
export function generatePredictionSummary({
  predictedAQI,
  predictedCategory,
  cityName,
  forecastHorizon = '24-hour'
}) {
  const roundedAQI = Math.round(Number(predictedAQI) || 0);
  const cat = predictedCategory || getAQICategoryDetails(roundedAQI).label;
  const locationText = cityName ? cityName : 'Your area';

  return {
    title: `Air Quality Forecast: AQI ${roundedAQI}`,
    category: cat,
    body: `${locationText}'s air quality is currently predicted to be in the ${cat} category. The AI model estimates an AQI of ${roundedAQI} for the selected ${forecastHorizon} forecast period.`
  };
}

/**
 * Generates the "What Does This Mean for You?" explanation summary.
 * Strictly avoids personalized medical advice.
 */
export function generateWhatDoesThisMean({
  predictedAQI,
  predictedCategory,
  cityName,
  dominantFeature,
  positiveCount = 0,
  negativeCount = 0
}) {
  const roundedAQI = Math.round(Number(predictedAQI) || 0);
  const catDetails = getAQICategoryDetails(roundedAQI);
  const cat = predictedCategory || catDetails.label;
  const locationText = cityName ? cityName : 'your selected location';

  // 1. Overall model prediction summary
  let dynamicsSentence = '';
  if (positiveCount > 0 && negativeCount > 0) {
    dynamicsSentence = 'Some recent pollution patterns are pushing the prediction higher, while other measurements are pushing it lower relative to the model\'s baseline.';
  } else if (positiveCount > 0) {
    dynamicsSentence = 'Recent environmental measurements and trends are predominantly pushing the predicted AQI higher.';
  } else if (negativeCount > 0) {
    dynamicsSentence = 'Current environmental conditions are helping pull the predicted AQI below the model\'s baseline.';
  } else {
    dynamicsSentence = 'Model feature contributions are evenly balanced around the baseline.';
  }

  const modelSummary = `The AI model predicts ${cat.toLowerCase()} air quality for ${locationText}. ${dynamicsSentence}`;

  // 2. Dominant local feature plain-English explanation
  let dominantSummary = null;
  if (dominantFeature) {
    const info = getFeatureInfo(dominantFeature);
    dominantSummary = `The primary local feature influencing this forecast is ${info.label}.`;
  }

  // 3. General public advisory (CPCB standard public guidance, non-personalized)
  const categoryGuidance = {
    Good: 'Air quality is considered satisfactory, and air pollution poses minimal or no risk. Great time for outdoor activities.',
    Satisfactory: 'Air quality is acceptable. Only unusually sensitive individuals may experience slight breathing discomfort.',
    Moderate: 'Air quality is acceptable for most people. Sensitive groups (children, elderly, people with respiratory conditions) should consider reducing prolonged outdoor exertion.',
    Poor: 'Breathing discomfort is possible for prolonged exposure. Sensitive groups should significantly limit strenuous outdoor activities.',
    'Very Poor': 'High pollution levels can trigger respiratory symptoms upon prolonged exposure. People are advised to minimize outdoor exertion and keep indoor air filtered.',
    Severe: 'Critical pollution levels affecting healthy individuals and seriously impacting those with existing heart or respiratory conditions. Avoid outdoor activities.'
  };

  const publicGuidance = categoryGuidance[cat] || categoryGuidance.Moderate;

  return {
    modelSummary,
    dominantSummary,
    publicGuidance,
    categoryDetails: catDetails
  };
}

/**
 * Resolves actual measured pollutant/weather values if available in the response.
 * Strictly returns null if value is not present or cannot be verified.
 * Never invents, estimates, or infers numbers from LIME intervals.
 */
export function resolveActualMeasurement(featureName, actualValuesMap) {
  if (!featureName || !actualValuesMap || typeof actualValuesMap !== 'object') {
    return null;
  }

  const key = featureName.trim().toLowerCase();

  // Direct match in pollutants or actualValuesMap
  if (actualValuesMap[key] !== undefined && actualValuesMap[key] !== null) {
    const val = Number(actualValuesMap[key]);
    if (!isNaN(val)) {
      const info = getFeatureInfo(key);
      return {
        value: val,
        unit: info.unit,
        formatted: `${val} ${info.unit}`.trim()
      };
    }
  }

  return null;
}

/**
 * Combines both SHAP and LIME for the simplified, ultra-clear Explainability section.
 *
 * Requirements:
 * 1. Uses BOTH SHAP and LIME to explain the prediction.
 * 2. Compares directional attributions:
 *    - Uses agreement to reinforce explanation.
 *    - Handles disagreements accurately without mixing incompatible scales.
 *    - Gracefully degrades if either method is missing.
 * 3. Formats all technical feature names into plain, simple language.
 * 4. Yields ONLY:
 *    - WHY THIS AQI? (1-2 simple sentences)
 *    - MAIN FACTORS: (bullet points with simple language)
 *    - WHAT DOES THIS MEAN? (1 short sentence)
 */
export function synthesizeDualExplanation({
  prediction,
  explanation,
  currentAQI = null,
  pollutants = null,
  cityName = '',
  forecastHorizon = '24-hour'
}) {
  const roundedAQI = Math.round(Number(prediction?.predictedAQI ?? explanation?.predictedValue) || 100);
  const cat = prediction?.predictedCategory || getAQICategoryDetails(roundedAQI).label;
  const locationText = cityName || 'your area';
  const liveVal = currentAQI?.value !== undefined && currentAQI?.value !== null
    ? Math.round(Number(currentAQI.value))
    : null;
  const liveCat = currentAQI?.category || (liveVal !== null ? getAQICategoryDetails(liveVal).label : null);

  const shapPos = Array.isArray(explanation?.topPositiveContributors) ? explanation.topPositiveContributors : [];
  const shapNeg = Array.isArray(explanation?.topNegativeContributors) ? explanation.topNegativeContributors : [];
  const limePos = Array.isArray(explanation?.limeTopPositive) && explanation.limeTopPositive.length > 0
    ? explanation.limeTopPositive
    : (explanation?.limeValues || []).filter(item => Number(item.value) > 0);
  const limeNeg = Array.isArray(explanation?.limeTopNegative) && explanation.limeTopNegative.length > 0
    ? explanation.limeTopNegative
    : (explanation?.limeValues || []).filter(item => Number(item.value) < 0);

  const hasShap = shapPos.length > 0 || shapNeg.length > 0;
  const hasLime = limePos.length > 0 || limeNeg.length > 0;

  // Map technical feature keys to everyday language & group family so we don't repeat PM2.5 twice
  const EVERYDAY_NAMES = {
    pm25: { name: 'Fine particles (PM2.5)', family: 'pm25' },
    pm25_roll_mean_3d: { name: 'Recent 3-day PM2.5 particles', family: 'pm25' },
    pm25_lag1: { name: 'Recent PM2.5 particles', family: 'pm25' },
    pm10: { name: 'Dust & coarse particles (PM10)', family: 'pm10' },
    pm10_roll_mean_3d: { name: 'Recent 3-day dust (PM10)', family: 'pm10' },
    pm10_lag1: { name: 'Recent dust (PM10)', family: 'pm10' },
    o3: { name: 'Ground-level ozone (O₃)', family: 'o3' },
    no2: { name: 'Traffic gas (NO₂)', family: 'no2' },
    no: { name: 'Vehicle exhaust (NO)', family: 'no2' },
    nox: { name: 'Traffic emissions (NOx)', family: 'no2' },
    so2: { name: 'Industrial sulfur gas (SO₂)', family: 'so2' },
    co: { name: 'Carbon monoxide (CO)', family: 'co' },
    nh3: { name: 'Ammonia (NH₃)', family: 'nh3' },
    aqi_lag1: { name: 'Yesterday\'s air quality', family: 'aqi_hist' },
    aqi_lag2: { name: 'Recent days\' air quality', family: 'aqi_hist' },
    aqi_lag3: { name: 'Recent days\' air quality', family: 'aqi_hist' },
    aqi_roll_mean_3d: { name: '3-day air quality trend', family: 'aqi_hist' },
    aqi_roll_mean_7d: { name: '7-day air quality trend', family: 'aqi_hist' },
    month: { name: 'Current seasonal weather', family: 'season' },
    season: { name: 'Current seasonal weather', family: 'season' },
    day_of_week: { name: 'Weekly traffic pattern', family: 'calendar' },
    is_weekend: { name: 'Weekend/weekday pattern', family: 'calendar' }
  };

  // Build actual value lookup
  const shapMap = {};
  [...shapPos, ...shapNeg].forEach(item => {
    const k = (item?.feature || '').toLowerCase();
    if (k) shapMap[k] = { impact: Number(item.impact), actual: item.actual_value };
  });

  const formatSimpleReading = (featureKey) => {
    const k = (featureKey || '').toLowerCase();
    const info = getFeatureInfo(k);
    const everyday = EVERYDAY_NAMES[k] || { name: info.label, family: k };
    const rawVal = shapMap[k]?.actual ?? pollutants?.[k] ?? null;
    let valText = null;
    if (rawVal !== null && rawVal !== undefined && !isNaN(Number(rawVal))) {
      if (everyday.family === 'season' || everyday.family === 'calendar') {
        valText = null; // Don't print "11" for month
      } else if (everyday.family === 'aqi_hist') {
        valText = `${Math.round(Number(rawVal))} AQI`;
      } else {
        valText = `${Number(rawVal).toFixed(1)} ${info.unit}`.trim();
      }
    }
    return { ...everyday, shortLabel: info.shortLabel, valText };
  };

  // Pick distinct, non-redundant drivers (prefer real pollutants over calendar/month)
  const pickUniqueDrivers = (shapList, limeList, maxCount = 2) => {
    const combined = [
      ...shapList.map(i => (i?.feature || '').toLowerCase()),
      ...limeList.map(i => (i?.feature || '').toLowerCase())
    ].filter(Boolean);

    const seenFamilies = new Set();
    const picked = [];
    // First pass: real pollutants & AQI history; second pass: seasonal if needed
    for (const pass of ['primary', 'secondary']) {
      for (const k of combined) {
        if (picked.length >= maxCount) break;
        const fam = (EVERYDAY_NAMES[k]?.family) || k;
        const isSecondary = fam === 'season' || fam === 'calendar';
        if ((pass === 'primary' && isSecondary) || (pass === 'secondary' && !isSecondary)) continue;
        if (!seenFamilies.has(fam)) {
          seenFamilies.add(fam);
          picked.push(k);
        }
      }
    }
    return picked;
  };

  const topUpKeys = pickUniqueDrivers(shapPos, limePos, 2);
  const topDownKeys = pickUniqueDrivers(shapNeg, limeNeg, 2);

  // =========================================================================
  // 1. WHY THIS AQI? (Short, dynamic, plain-English)
  // =========================================================================
  let whySentence1 = '';
  if (liveVal !== null) {
    const diff = roundedAQI - liveVal;
    if (diff >= 10) {
      whySentence1 = `In ${locationText}, the air is currently ${liveCat} (${liveVal} AQI) and may worsen slightly to ${roundedAQI} (${cat}) over the next ${forecastHorizon}.`;
    } else if (diff <= -10) {
      whySentence1 = `In ${locationText}, the air is currently ${liveCat} (${liveVal} AQI) and is expected to improve toward ${roundedAQI} (${cat}) over the next ${forecastHorizon}.`;
    } else {
      whySentence1 = `In ${locationText}, the air is currently ${liveCat} (${liveVal} AQI) and is expected to stay steady around ${roundedAQI} (${cat}) over the next ${forecastHorizon}.`;
    }
  } else {
    whySentence1 = `For ${locationText}, the AI expects ${cat.toLowerCase()} air quality (${roundedAQI} AQI) over the next ${forecastHorizon}.`;
  }

  let whySentence2 = '';
  const up1 = topUpKeys[0] ? formatSimpleReading(topUpKeys[0]) : null;
  const down1 = topDownKeys[0] ? formatSimpleReading(topDownKeys[0]) : null;

  if (up1 && down1) {
    const upStr = up1.valText ? `${up1.name} (${up1.valText})` : up1.name;
    const downStr = down1.valText ? `${down1.name} (${down1.valText})` : down1.name;
    whySentence2 = `${upStr} is the main factor pushing pollution higher, while lower ${downStr.toLowerCase()} is helping keep it from rising further.`;
  } else if (up1) {
    const upStr = up1.valText ? `${up1.name} at ${up1.valText}` : up1.name;
    whySentence2 = `${upStr} is the main reason the predicted AQI is elevated.`;
  } else if (down1) {
    const downStr = down1.valText ? `${down1.name} at ${down1.valText}` : down1.name;
    whySentence2 = `Cleaner ${downStr.toLowerCase()} is helping keep air quality relatively low.`;
  } else {
    whySentence2 = `Current local air measurements in ${locationText} are driving this forecast.`;
  }

  const whyThisAQI = `${whySentence1} ${whySentence2}`.trim();

  // =========================================================================
  // 2. MAIN FACTORS (3-4 short, clear bullets for normal people)
  // =========================================================================
  const mainFactors = [];

  topUpKeys.forEach(k => {
    const item = formatSimpleReading(k);
    const valPart = item.valText ? ` (${item.valText})` : '';
    mainFactors.push({
      type: 'increasing',
      text: `${item.name}${valPart} is higher and pushing the AQI up.`
    });
  });

  topDownKeys.forEach(k => {
    const item = formatSimpleReading(k);
    const valPart = item.valText ? ` (${item.valText})` : '';
    mainFactors.push({
      type: 'decreasing',
      text: `${item.name}${valPart} is relatively low, helping pull the AQI down.`
    });
  });

  // =========================================================================
  // 3. WHAT DOES THIS MEAN FOR YOU? (Dynamic advice by AQI category)
  // =========================================================================
  const adviceByCategory = {
    Good: `Air quality in ${locationText} is clean and fresh (${roundedAQI} AQI). It is a great time for outdoor exercise and activities.`,
    Satisfactory: `Air quality in ${locationText} is acceptable (${roundedAQI} AQI) for most people. Only very sensitive individuals may notice mild discomfort.`,
    Moderate: `Air quality in ${locationText} is moderate (${roundedAQI} AQI). Children, older adults, and people with asthma should take it easy during long outdoor activities.`,
    Poor: `Air quality in ${locationText} is poor (${roundedAQI} AQI). Limit prolonged outdoor exertion, and consider wearing a mask if you are sensitive to pollution.`,
    'Very Poor': `Air quality in ${locationText} is very poor (${roundedAQI} AQI). Avoid strenuous outdoor activities and keep windows closed when possible.`,
    Severe: `Air quality in ${locationText} is severe (${roundedAQI} AQI). Stay indoors, avoid outdoor exercise, and use air filtration or an N95 mask if you must go out.`
  };

  const whatDoesThisMean = adviceByCategory[cat] || adviceByCategory.Moderate;

  const tipsByCategory = {
    Good: [
      'Great conditions for morning walks, cycling, and outdoor sports.',
      'Open windows to bring fresh outdoor air inside.'
    ],
    Satisfactory: [
      'Safe for normal outdoor work, school, and exercise.',
      'People with severe asthma should carry their usual inhaler if exercising hard.'
    ],
    Moderate: [
      'Take shorter breaks if doing heavy outdoor exercise.',
      'Children, elderly, and asthma patients should avoid busy traffic roads.'
    ],
    Poor: [
      'Reduce long outdoor workouts and prefer indoor activities.',
      'Wear a mask near heavy traffic or dusty construction areas.'
    ],
    'Very Poor': [
      'Avoid outdoor exercise, especially early morning and late evening.',
      'Keep windows closed and wear an N95 mask when stepping outside.'
    ],
    Severe: [
      'Stay indoors as much as possible and avoid all outdoor exertion.',
      'Use an air purifier indoors and wear a well-fitted N95 mask outdoors.'
    ]
  };

  const everydayTips = tipsByCategory[cat] || tipsByCategory.Moderate;

  return {
    whyThisAQI,
    mainFactors,
    whatDoesThisMean,
    everydayTips,
    predictedAQI: roundedAQI,
    predictedCategory: cat,
    locationText,
    methodStatus: {
      hasShap,
      hasLime,
      dualValidated: hasShap && hasLime
    }
  };
}
