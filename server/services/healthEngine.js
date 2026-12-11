/**
 * Health Recommendation Engine for AQI Vision
 * Generates evidence-based advisories across demographic groups based on AQI and dominant pollutant.
 * Disclaimer: Educational and health awareness only, not medical diagnosis.
 */

function generateHealthAdvisories(aqi, dominantPollutant = 'PM2.5') {
  let category = 'Good';
  let severityLevel = 'Low';
  let color = '#10B981';

  let general = '';
  let children = '';
  let elderly = '';
  let sensitive = '';
  let precautions = [];

  if (aqi <= 50) {
    category = 'Good';
    severityLevel = 'Minimal Risk';
    color = '#10B981';
    general = 'Air quality is considered satisfactory, and air pollution poses little or no risk.';
    children = 'Ideal conditions for outdoor sports, playground activities, and recreation.';
    elderly = 'Safe for routine outdoor walks and morning exercises.';
    sensitive = 'No precautionary actions required. Breathe freely.';
    precautions = [
      'Enjoy outdoor activities without restrictions',
      'Open windows for natural ventilation and fresh airflow'
    ];
  } else if (aqi <= 100) {
    category = 'Satisfactory';
    severityLevel = 'Minor Risk';
    color = '#3B82F6';
    general = 'Air quality is acceptable; however, very sensitive individuals may experience minor irritation.';
    children = 'Safe for normal outdoor physical play and schooling.';
    elderly = 'Generally safe, maintain typical activity patterns.';
    sensitive = 'Unusually sensitive people should consider limiting continuous heavy outdoor exertion.';
    precautions = [
      'Outdoor activities are generally safe for all individuals',
      'Individuals with severe chronic respiratory ailments should monitor symptoms'
    ];
  } else if (aqi <= 200) {
    category = 'Moderate';
    severityLevel = 'Moderate Risk';
    color = '#F59E0B';
    general = 'May cause breathing discomfort to people with lung disease, asthma, and discomfort to children and older adults.';
    children = 'Reduce intense prolonged running or strenuous outdoor physical education.';
    elderly = 'Limit extended morning walks during peak traffic hours.';
    sensitive = 'Keep quick-relief inhalers handy; avoid heavy outdoor aerobic workouts.';
    precautions = [
      'Consider shifting intense cardio workouts indoors',
      'Close windows during morning and evening vehicular rush hours',
      'Stay hydrated to help soothe throat and airway passages'
    ];
  } else if (aqi <= 300) {
    category = 'Poor';
    severityLevel = 'High Risk';
    color = '#F97316';
    general = 'Breathing discomfort to most people on prolonged exposure; significant irritation to individuals with heart/lung disease.';
    children = 'Avoid prolonged outdoor play and sports practice.';
    elderly = 'Remain indoors as much as possible; avoid strenuous physical effort.';
    sensitive = 'Avoid outdoor exertion entirely. Take prescribed preventive medications.';
    precautions = [
      'Wear a well-fitted N95/N99 respirator mask if venturing outdoors',
      'Run indoor HEPA air purifiers in closed rooms',
      'Keep indoor plants (Areca Palm, Snake Plant) to assist micro-filtration',
      'Avoid morning runs when thermal inversion traps heavy pollutants'
    ];
  } else if (aqi <= 400) {
    category = 'Very Poor';
    severityLevel = 'Very High Risk';
    color = '#EF4444';
    general = 'Causes respiratory illness on prolonged exposure. Effect may be more pronounced in people with lung and heart diseases.';
    children = 'Keep children indoors. Postpone all outdoor sports events and recess activities.';
    elderly = 'Strictly stay indoors in sealed rooms with active air purification.';
    sensitive = 'High risk of acute exacerbations; consult your physician if breathlessness occurs.';
    precautions = [
      'Strictly avoid all outdoor strenuous physical activities',
      'Wear high-efficiency N95 particulate respirators if outdoors is unavoidable',
      'Seal window and door cracks to prevent toxic particulate infiltration',
      'Use saline nasal irrigation to clear particulate matter from nasal airways'
    ];
  } else {
    category = 'Severe';
    severityLevel = 'Hazardous / Emergency';
    color = '#7F1D1D';
    general = 'Affects healthy people and seriously impacts those with existing diseases. Severe health warnings of emergency conditions.';
    children = 'Complete restriction on outdoor exposure. Keep doors and windows tightly shut.';
    elderly = 'Emergency danger for cardiovascular and pulmonary events; continuous indoor stay required.';
    sensitive = 'Extreme danger zone. Seek immediate medical attention if experiencing chest tightness or wheezing.';
    precautions = [
      'Remain strictly inside sealed, air-filtered environments',
      'Cease all outdoor activities and exercise',
      'Operate high-efficiency HEPA purifiers continuously',
      'Keep emergency medical contacts and asthma rescue medications on immediate standby'
    ];
  }

  // Tailored pollutant-specific nuance
  let pollutantSpecificAdvice = '';
  if (dominantPollutant.toUpperCase().includes('PM2.5')) {
    pollutantSpecificAdvice = 'Microscopic PM2.5 particulates penetrate deep into the alveolar sacs and bloodstream. Use particulate N95 filtration.';
  } else if (dominantPollutant.toUpperCase().includes('PM10')) {
    pollutantSpecificAdvice = 'Coarse PM10 dust irritates upper respiratory tracts and eyes. Wash face and eyes upon returning from dusty outdoor zones.';
  } else if (dominantPollutant.toUpperCase().includes('NO2')) {
    pollutantSpecificAdvice = 'Nitrogen Dioxide is primarily emitted from vehicular tailpipes and causes inflamed bronchial tubes. Avoid heavy traffic corridors.';
  } else if (dominantPollutant.toUpperCase().includes('OZONE') || dominantPollutant.toUpperCase().includes('O3')) {
    pollutantSpecificAdvice = 'Ground-level ozone spikes during sunny afternoon heat. Plan workouts for early morning before solar photochemical reactions occur.';
  }

  return {
    aqi,
    category,
    severityLevel,
    color,
    dominantPollutant,
    pollutantSpecificAdvice,
    demographics: {
      general,
      children,
      elderly,
      sensitive
    },
    precautions,
    disclaimer: 'This health awareness module is provided for informational and preventive guidance only. It is not intended as a medical diagnosis. Consult qualified healthcare professionals for medical advice.'
  };
}

module.exports = {
  generateHealthAdvisories
};
