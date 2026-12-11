
/**
 * Verification test suite for Explainability featureDictionary & human explanation generators.
 * Tests edge cases, different cities, AQI categories, feature mappings, and LIME weights.
 */

import {
  FEATURE_INFO_MAP,
  getFeatureInfo,
  calculateInfluenceStrength,
  generatePredictionSummary,
  generateWhatDoesThisMean,
  resolveActualMeasurement,
  synthesizeDualExplanation
} from './featureDictionary.js';

import { getAQICategoryDetails } from './aqiStandards.js';

let totalTests = 0;
let passedTests = 0;

function assert(condition, message) {
  totalTests++;
  if (!condition) {
    console.error(`❌ FAILED: ${message}`);
    throw new Error(message);
  } else {
    passedTests++;
    console.log(`✅ PASSED: ${message}`);
  }
}

console.log('\n--- Test 1: Feature Mapping for Required Technical Features ---');
const requiredFeatures = [
  { raw: 'pm25', expected: 'Fine particulate matter (PM2.5)' },
  { raw: 'pm25_roll_mean_3d', expected: 'Average PM2.5 level over the last 3 days' },
  { raw: 'pm25_lag1', expected: 'Previous PM2.5 reading' },
  { raw: 'aqi_roll_mean_7d', expected: 'Average AQI over the last 7 days' },
  { raw: 'aqi_lag3', expected: 'AQI recorded 3 time steps earlier' },
  { raw: 'nox', expected: 'Nitrogen oxides (NOx)' },
  { raw: 'no', expected: 'Nitric oxide (NO)' },
  { raw: 'co', expected: 'Carbon monoxide (CO)' },
  { raw: 'pm10', expected: 'Coarse particulate matter (PM10)' },
  { raw: 'o3', expected: 'Ground-level ozone (O₃)' },
  { raw: 'so2', expected: 'Sulfur dioxide (SO₂)' },
  { raw: 'no2', expected: 'Nitrogen dioxide (NO₂)' },
  { raw: 'nh3', expected: 'Ammonia (NH₃)' },
  { raw: 'season', expected: 'Seasonal weather pattern' },
  { raw: 'aqi_roll_mean_3d', expected: 'Average AQI over the last 3 days' }
];

for (const f of requiredFeatures) {
  const info = getFeatureInfo(f.raw);
  assert(info.label === f.expected, `Feature ${f.raw} maps to "${f.expected}" (got "${info.label}")`);
  assert(info.positiveSentence && info.positiveSentence.length > 10, `Feature ${f.raw} has positive explanation sentence`);
  assert(info.negativeSentence && info.negativeSentence.length > 10, `Feature ${f.raw} has negative explanation sentence`);
}

console.log('\n--- Test 2: Dynamic Pattern Resolution (Rolling means & Lags) ---');
const dynamicRoll = getFeatureInfo('pm25_roll_mean_5d');
assert(dynamicRoll.label.includes('last 5 days'), 'Dynamic 5-day rolling mean correctly resolved');

const dynamicLag = getFeatureInfo('pm10_lag4');
assert(dynamicLag.label.includes('4 time steps earlier'), 'Dynamic lag-4 correctly resolved');

const arbitraryUnknown = getFeatureInfo('unknown_atmospheric_factor');
assert(arbitraryUnknown.label === 'Unknown Atmospheric Factor', 'Graceful fallback for unknown factor without underscores');

console.log('\n--- Test 3: Influence Strength Calculation (Documented Ratio Rule) ---');
// Rule: >= 67% max -> Strong, >= 33% -> Moderate, < 33% -> Small
const maxWeight = 10.0;
const strong = calculateInfluenceStrength(8.5, maxWeight);
assert(strong.level === 'strong' && strong.label === 'Strong influence', '8.5 / 10.0 is Strong influence');

const moderate = calculateInfluenceStrength(5.0, maxWeight);
assert(moderate.level === 'moderate' && moderate.label === 'Moderate influence', '5.0 / 10.0 is Moderate influence');

const small = calculateInfluenceStrength(1.5, maxWeight);
assert(small.level === 'small' && small.label === 'Small influence', '1.5 / 10.0 is Small influence');

// Edge case: max weight is 0
const zeroMax = calculateInfluenceStrength(0, 0);
assert(zeroMax.level === 'small', 'Zero max weight yields Small influence safely');

console.log('\n--- Test 4: Dynamic Prediction Summary (No Hardcoded AQI or Category) ---');
const summary169 = generatePredictionSummary({
  predictedAQI: 169.4,
  predictedCategory: 'Moderate',
  cityName: 'Delhi'
});
assert(summary169.title === 'Air Quality Forecast: AQI 169', 'Title matches "Air Quality Forecast: AQI 169"');
assert(summary169.category === 'Moderate', 'Category is Moderate');
assert(summary169.body.includes("Delhi's air quality is currently predicted to be in the Moderate category."), 'Body dynamically includes city and category');
assert(summary169.body.includes("estimates an AQI of 169"), 'Body dynamically includes AQI 169');

const summaryGood = generatePredictionSummary({
  predictedAQI: 42,
  cityName: 'Shimla'
});
assert(summaryGood.title === 'Air Quality Forecast: AQI 42', 'Title matches "Air Quality Forecast: AQI 42"');
assert(summaryGood.category === 'Good', 'Category dynamically calculated as Good');
assert(summaryGood.body.includes("Shimla's air quality is currently predicted to be in the Good category."), 'Good category in body');

console.log('\n--- Test 5: "What Does This Mean for You?" Generation ---');
const meanSummary = generateWhatDoesThisMean({
  predictedAQI: 169,
  predictedCategory: 'Moderate',
  cityName: 'Delhi',
  dominantFeature: 'pm25_roll_mean_3d',
  positiveCount: 3,
  negativeCount: 2
});
assert(meanSummary.modelSummary.includes('moderate air quality for Delhi'), 'Model summary has category and city');
assert(meanSummary.modelSummary.includes('Some recent pollution patterns are pushing the prediction higher, while other measurements are pushing it lower'), 'Dynamics balanced sentence included');
assert(meanSummary.dominantSummary.includes('Average PM2.5 level over the last 3 days'), 'Dominant factor explained in simple language');
assert(meanSummary.publicGuidance.includes('Sensitive groups'), 'General public advisory provided');
assert(!meanSummary.publicGuidance.includes('prescribe') && !meanSummary.publicGuidance.includes('dosage'), 'No personalized medical advice generated');

console.log('\n--- Test 6: Actual Measurement Resolution (Never Fabricated) ---');
const pollutantsMap = { pm25: 58.2, no2: 34.0 };
const resolvedPm25 = resolveActualMeasurement('pm25', pollutantsMap);
assert(resolvedPm25 !== null && resolvedPm25.value === 58.2 && resolvedPm25.unit === 'µg/m³', 'Resolved real pm25 measurement');

const resolvedMissing = resolveActualMeasurement('pm25_roll_mean_3d', pollutantsMap);
assert(resolvedMissing === null, 'Rolling mean not in pollutants map safely returns null (never fabricated)');

console.log('\n--- Test 7: Dual SHAP + LIME Synthesis (Simple UI Requirements) ---');

// Case A: Both SHAP and LIME agree on pm25 increasing and no2 decreasing
const dualA = synthesizeDualExplanation({
  prediction: { predictedAQI: 169, predictedCategory: 'Moderate' },
  explanation: {
    predictedValue: 169,
    topPositiveContributors: [{ feature: 'pm25', impact: 28.5 }],
    topNegativeContributors: [{ feature: 'no2', impact: -12.3 }],
    limeTopPositive: [{ feature: 'pm25', value: 0.05 }],
    limeTopNegative: [{ feature: 'no2', value: -0.02 }],
    dominantPollutant: 'pm25'
  },
  cityName: 'Delhi'
});

assert(dualA.whyThisAQI.includes('predicts an AQI of 169'), 'Case A: Contains predicted AQI 169');
assert(dualA.whyThisAQI.includes('available pollution measurements and recent air quality patterns'), 'Case A: Contains pattern explanation');
assert(dualA.whyThisAQI.includes('Both the SHAP and LIME models agree'), 'Case A: Agreement reinforced');
assert(dualA.mainFactors.length >= 2, 'Case A: Returns clear main factors');
assert(dualA.mainFactors.some(f => f.text.includes('confirmed by both SHAP and LIME')), 'Case A: Main factors note dual confirmation');
assert(dualA.whatDoesThisMean === 'The model predicts moderate air quality for Delhi and the selected forecast period.', 'Case A: What Does This Mean matches short sentence specification');

// Case B: Disagreement handling without score conflation
const dualB = synthesizeDualExplanation({
  prediction: { predictedAQI: 210, predictedCategory: 'Poor' },
  explanation: {
    predictedValue: 210,
    topPositiveContributors: [{ feature: 'pm10', impact: 20 }],
    topNegativeContributors: [{ feature: 'so2', impact: -5 }],
    limeTopPositive: [{ feature: 'so2', value: 0.01 }], // LIME says SO2 is slightly positive
    limeTopNegative: [{ feature: 'co', value: -0.02 }]
  },
  cityName: 'Mumbai'
});
assert(dualB.mainFactors.some(f => f.type === 'disagreement'), 'Case B: Disagreement identified and handled accurately without mixing values');
assert(dualB.whatDoesThisMean.includes('poor air quality for Mumbai'), 'Case B: Category and city correctly updated');

// Case C: Graceful fallback if LIME is empty
const dualC = synthesizeDualExplanation({
  prediction: { predictedAQI: 75, predictedCategory: 'Satisfactory' },
  explanation: {
    predictedValue: 75,
    topPositiveContributors: [{ feature: 'o3', impact: 10 }],
    topNegativeContributors: [{ feature: 'pm25', impact: -15 }],
    limeValues: []
  },
  cityName: 'Bengaluru'
});
assert(dualC.whyThisAQI.includes('75'), 'Case C: Fallback handles missing LIME without crashing');
assert(dualC.whatDoesThisMean.includes('satisfactory air quality for Bengaluru'), 'Case C: Meaning reflects satisfactory category');

console.log(`\n🎉 ALL ${totalTests} TESTS PASSED SUCCESSFULLY! (${passedTests}/${totalTests})\n`);
