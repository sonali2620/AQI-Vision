/**
 * CPCB Indian National Air Quality Index Standards & Breakpoints
 */

export const AQI_CATEGORIES = {
  GOOD: { label: 'Good', range: '0 - 50', color: '#10B981', textColor: '#34D399', bgClass: 'badge-good' },
  SATISFACTORY: { label: 'Satisfactory', range: '51 - 100', color: '#3B82F6', textColor: '#60A5FA', bgClass: 'badge-satisfactory' },
  MODERATE: { label: 'Moderate', range: '101 - 200', color: '#F59E0B', textColor: '#FBBF24', bgClass: 'badge-moderate' },
  POOR: { label: 'Poor', range: '201 - 300', color: '#F97316', textColor: '#FB923C', bgClass: 'badge-poor' },
  VERY_POOR: { label: 'Very Poor', range: '301 - 400', color: '#EF4444', textColor: '#F87171', bgClass: 'badge-very-poor' },
  SEVERE: { label: 'Severe', range: '401 - 500', color: '#991B1B', textColor: '#FCA5A5', bgClass: 'badge-severe' }
};

export function getAQICategoryDetails(aqi) {
  const val = Number(aqi) || 0;
  if (val <= 50) return AQI_CATEGORIES.GOOD;
  if (val <= 100) return AQI_CATEGORIES.SATISFACTORY;
  if (val <= 200) return AQI_CATEGORIES.MODERATE;
  if (val <= 300) return AQI_CATEGORIES.POOR;
  if (val <= 400) return AQI_CATEGORIES.VERY_POOR;
  return AQI_CATEGORIES.SEVERE;
}

export const POLLUTANT_METRICS = {
  pm25: { name: 'PM2.5', label: 'Fine Particulates', unit: 'µg/m³', safeLimit: 60, desc: 'Particles ≤ 2.5 µm that penetrate deep into the bloodstream and lungs.' },
  pm10: { name: 'PM10', label: 'Coarse Dust', unit: 'µg/m³', safeLimit: 100, desc: 'Inhalable particulate matter from construction, road dust, and mechanical abrasion.' },
  no2: { name: 'NO2', label: 'Nitrogen Dioxide', unit: 'µg/m³', safeLimit: 80, desc: 'Toxic gas generated from motor vehicles, diesel engines, and thermal power plants.' },
  so2: { name: 'SO2', label: 'Sulfur Dioxide', unit: 'µg/m³', safeLimit: 80, desc: 'Pungent acidic emission from industrial refineries, coal combustion, and brick kilns.' },
  co: { name: 'CO', label: 'Carbon Monoxide', unit: 'mg/m³', safeLimit: 2.0, desc: 'Colorless, odorless gas binding to hemoglobin from incomplete fuel combustion.' },
  o3: { name: 'O3', label: 'Ground Ozone', unit: 'µg/m³', safeLimit: 100, desc: 'Secondary pollutant formed by atmospheric photochemical reaction of NOx and sunlight.' },
  nh3: { name: 'NH3', label: 'Ammonia', unit: 'µg/m³', safeLimit: 400, desc: 'Pungent gas emitted from agriculture, livestock, and wastewater decomposition.' }
};
