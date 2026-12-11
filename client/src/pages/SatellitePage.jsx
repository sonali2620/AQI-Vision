import React, { useState, useEffect } from 'react';
import {
  Globe2,
  Layers,
  MapPin,
  Activity,
  Info,
  AlertCircle,
  RefreshCw,
  CheckCircle2
} from 'lucide-react';
import { useLocation } from '../context/LocationContext';
import LocationBar from '../components/LocationBar';
import SatelliteMap from '../components/SatelliteMap';
import { fetchLiveAQI, fetchAQIZones, fetchSatelliteObservation } from '../services/api';
import { getAQICategoryDetails } from '../utils/aqiStandards';

/**
 * Returns a friendly, simple message explaining what the current AQI means for normal people
 */
function getAQIExplanation(aqi, category, city) {
  const val = Number(aqi);
  if (isNaN(val)) return 'Air quality data is currently being retrieved for this area.';

  if (val <= 50) {
    return `Air quality in ${city} is Good. Air pollution poses little or no risk, making it an ideal day to enjoy outdoor activities and fresh air.`;
  }
  if (val <= 100) {
    return `Air quality in ${city} is Satisfactory. Air quality is acceptable for most people. Unusually sensitive individuals may notice mild breathing discomfort during prolonged outdoor exertion.`;
  }
  if (val <= 200) {
    return `Air quality in ${city} is Moderate. Breathing air is generally acceptable, but children, the elderly, and individuals with respiratory conditions like asthma should consider pacing heavy outdoor exertion.`;
  }
  if (val <= 300) {
    return `Air quality in ${city} is Poor. Breathing discomfort is possible for healthy individuals on prolonged exposure, and more pronounced for sensitive groups. Limit prolonged outdoor exertion.`;
  }
  if (val <= 400) {
    return `Air quality in ${city} is Very Poor. Prolonged exposure may lead to respiratory discomfort or illness. Avoid heavy outdoor exertion and consider wearing a protective mask outdoors.`;
  }
  return `Air quality in ${city} is Severe. Everyone may experience health effects, and vulnerable individuals should strictly remain indoors with windows closed.`;
}

const SATELLITE_LAYER_OPTIONS = [
  { id: 'NO2', label: 'Sentinel-5P NO₂' },
  { id: 'AOD', label: 'MODIS Aerosol / Haze (PM2.5)' },
  { id: 'SO2', label: 'OMI/S5P SO₂' },
  { id: 'AER_AI', label: 'Dust & Smoke (AER_AI)' }
];

export default function SatellitePage() {
  const { selectedCity, coordinates, selectCity } = useLocation();

  // Simple controls: mapType ('satellite' | 'normal'), color-coded AQI zones, and satellite overlay
  const [mapType, setMapType] = useState('satellite');
  const [showColorZones, setShowColorZones] = useState(true);
  const [showPollutionLayer, setShowPollutionLayer] = useState(false);
  const [selectedPollutant, setSelectedPollutant] = useState('NO2');

  // Data states
  const [liveAQIData, setLiveAQIData] = useState(null);
  const [aqiZones, setAqiZones] = useState([]);
  const [satelliteData, setSatelliteData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch actual live AQI and surrounding color-coded AQI zones whenever location changes
  useEffect(() => {
    let isCancelled = false;

    async function loadData() {
      setLoading(true);
      setError(null);

      const city = selectedCity || 'Pune';
      const params = { city };
      if (coordinates?.lat !== undefined && coordinates?.lng !== undefined) {
        params.lat = coordinates.lat;
        params.lng = coordinates.lng;
      }

      try {
        // 1. Fetch real-time ground AQI data and surrounding spatial AQI zones in parallel
        const [aqiRes, zonesRes] = await Promise.allSettled([
          fetchLiveAQI(params),
          fetchAQIZones(params)
        ]);

        if (aqiRes.status !== 'fulfilled') {
          throw aqiRes.reason;
        }

        const aqiData = aqiRes.value?.data || null;
        if (!isCancelled) {
          setLiveAQIData(aqiData);
          setAqiZones(
            zonesRes.status === 'fulfilled' && Array.isArray(zonesRes.value?.data?.zones)
              ? zonesRes.value.data.zones
              : []
          );
        }
      } catch (err) {
        if (!isCancelled) {
          setError(err.response?.data?.error || err.message || 'Unable to load environmental data.');
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      isCancelled = true;
    };
  }, [selectedCity, coordinates?.lat, coordinates?.lng]);

  // Fetch genuine satellite observation data when location or chosen satellite pollutant layer changes
  useEffect(() => {
    let isCancelled = false;

    async function loadSatellite() {
      const city = selectedCity || 'Pune';
      const lat = coordinates?.lat ?? liveAQIData?.location?.latitude ?? 18.5204;
      const lng = coordinates?.lng ?? liveAQIData?.location?.longitude ?? 73.8567;

      try {
        const satRes = await fetchSatelliteObservation({
          city,
          lat,
          lng,
          pollutant: selectedPollutant
        });
        if (!isCancelled) {
          setSatelliteData(satRes?.success ? satRes.data : null);
        }
      } catch {
        if (!isCancelled) {
          setSatelliteData(null);
        }
      }
    }

    loadSatellite();

    return () => {
      isCancelled = true;
    };
  }, [selectedCity, coordinates?.lat, coordinates?.lng, liveAQIData?.location?.latitude, liveAQIData?.location?.longitude, selectedPollutant]);

  // Resolved display values
  const currentCityName = liveAQIData?.location?.city || selectedCity || 'Pune';
  const effectiveLat = coordinates?.lat ?? liveAQIData?.location?.latitude ?? 18.5204;
  const effectiveLng = coordinates?.lng ?? liveAQIData?.location?.longitude ?? 73.8567;

  const currentAQI = liveAQIData ? liveAQIData.aqi : null;
  const currentCategory = liveAQIData?.category || 'Loading...';
  const categoryDetails = getAQICategoryDetails(currentAQI);
  const dominantPollutant = liveAQIData?.dominantPollutant || 'PM2.5';
  const explanationMessage = getAQIExplanation(currentAQI, currentCategory, currentCityName);

  const hasSatellitePollutionData = Boolean(satelliteData?.visualization?.tileUrlTemplate);

  // Identify highest and lowest AQI sectors in the surrounding area for quick comparison
  const validZones = aqiZones.filter(z => z && z.aqi !== null && z.aqi !== undefined);
  const sortedZones = [...validZones].sort((a, b) => b.aqi - a.aqi);
  const highestZone = sortedZones[0] || null;
  const cleanestZone = sortedZones.length > 1 ? sortedZones[sortedZones.length - 1] : null;

  return (
    <div className="page-wrapper">
      <div className="container" style={{ maxWidth: '1100px' }}>

        {/* 1. Page Header: Title & Selected Location */}
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '0.75rem' }}>
            <div>
              <h1 style={{
                fontSize: '2rem',
                fontWeight: 800,
                letterSpacing: '-0.02em',
                margin: '0 0 0.25rem',
                display: 'flex',
                alignItems: 'center',
                gap: '10px'
              }}>
                <Globe2 size={28} color="#38bdf8" />
                Satellite View
              </h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1rem', color: 'var(--text-secondary)' }}>
                <span>Location:</span>
                <strong style={{ color: '#f8fafc', fontSize: '1.1rem' }}>
                  {currentCityName}
                </strong>
                {effectiveLat !== undefined && effectiveLng !== undefined && (
                  <span style={{
                    fontSize: '0.8rem',
                    color: 'var(--text-muted)',
                    background: 'rgba(255, 255, 255, 0.05)',
                    padding: '0.15rem 0.5rem',
                    borderRadius: '4px'
                  }}>
                    {effectiveLat.toFixed(2)}°N, {effectiveLng.toFixed(2)}°E
                  </span>
                )}
              </div>
            </div>

            {loading && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', color: '#38bdf8' }}>
                <RefreshCw size={14} className="animate-spin" />
                <span>Updating area view...</span>
              </div>
            )}
          </div>

          {/* Location Selector Bar: allows users to select Pune, Delhi, use GPS, or search any city */}
          <LocationBar />
        </div>

        {/* 2. Map View Controls: Satellite View / Normal Map Toggle */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginBottom: '0.75rem'
        }}>
          {/* Toggle between Satellite View and Normal Map */}
          <div style={{
            display: 'inline-flex',
            background: 'rgba(15, 23, 42, 0.85)',
            padding: '4px',
            borderRadius: '10px',
            border: '1px solid var(--border-subtle)'
          }}>
            <button
              type="button"
              onClick={() => setMapType('satellite')}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 600,
                border: 'none',
                cursor: 'pointer',
                background: mapType === 'satellite' ? 'linear-gradient(135deg, #0284c7, #2563eb)' : 'transparent',
                color: mapType === 'satellite' ? '#ffffff' : '#94a3b8',
                transition: 'all 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: mapType === 'satellite' ? '0 0 12px rgba(56, 189, 248, 0.4)' : 'none'
              }}
            >
              <Globe2 size={15} /> Satellite View
            </button>
            <button
              type="button"
              onClick={() => setMapType('normal')}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 600,
                border: 'none',
                cursor: 'pointer',
                background: mapType === 'normal' ? 'linear-gradient(135deg, #0284c7, #2563eb)' : 'transparent',
                color: mapType === 'normal' ? '#ffffff' : '#94a3b8',
                transition: 'all 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: mapType === 'normal' ? '0 0 12px rgba(56, 189, 248, 0.4)' : 'none'
              }}
            >
              <Layers size={15} /> Normal Map
            </button>
          </div>

          {/* Pollution Color & Satellite Overlay Controls */}
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
            <label style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer',
              fontSize: '13px',
              color: showColorZones ? '#34d399' : '#cbd5e1',
              background: 'rgba(15, 23, 42, 0.75)',
              padding: '7px 14px',
              borderRadius: '8px',
              border: `1px solid ${showColorZones ? 'rgba(52, 211, 153, 0.4)' : 'var(--border-subtle)'}`,
              userSelect: 'none'
            }}>
              <input
                type="checkbox"
                checked={showColorZones}
                onChange={(e) => setShowColorZones(e.target.checked)}
                style={{ accentColor: '#10b981', width: '15px', height: '15px', cursor: 'pointer' }}
              />
              <span>Color-Coded AQI Zones</span>
            </label>

            {hasSatellitePollutionData && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: 'rgba(15, 23, 42, 0.75)',
                padding: '5px 12px',
                borderRadius: '8px',
                border: `1px solid ${showPollutionLayer ? 'rgba(56, 189, 248, 0.4)' : 'var(--border-subtle)'}`
              }}>
                <label style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  fontSize: '13px',
                  color: showPollutionLayer ? '#38bdf8' : '#cbd5e1',
                  userSelect: 'none'
                }}>
                  <input
                    type="checkbox"
                    checked={showPollutionLayer}
                    onChange={(e) => setShowPollutionLayer(e.target.checked)}
                    style={{ accentColor: '#38bdf8', width: '15px', height: '15px', cursor: 'pointer' }}
                  />
                  <span>Satellite Layer</span>
                </label>

                <select
                  value={selectedPollutant}
                  onChange={(e) => {
                    setSelectedPollutant(e.target.value);
                    if (!showPollutionLayer) setShowPollutionLayer(true);
                  }}
                  aria-label="Select satellite pollutant layer"
                  style={{
                    background: 'rgba(2, 6, 23, 0.8)',
                    color: '#e2e8f0',
                    border: '1px solid rgba(255, 255, 255, 0.14)',
                    borderRadius: '6px',
                    padding: '3px 8px',
                    fontSize: '12px',
                    cursor: 'pointer'
                  }}
                >
                  {SATELLITE_LAYER_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* 3. High-Resolution Satellite Map Focused on the Selected Area */}
        <SatelliteMap
          city={currentCityName}
          latitude={effectiveLat}
          longitude={effectiveLng}
          mapType={mapType}
          showColorZones={showColorZones}
          aqiZones={aqiZones}
          liveAQIData={liveAQIData}
          showPollutionLayer={showPollutionLayer}
          observationData={satelliteData}
          onLocationSelect={(lat, lng) => {
            selectCity(`Location (${lat.toFixed(2)}, ${lng.toFixed(2)})`, lat, lng);
          }}
        />

        {/* Quick Hotspot vs Cleanest Area Strip */}
        {highestZone && (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '0.75rem',
            marginTop: '1rem'
          }}>
            <button
              type="button"
              onClick={() => selectCity(highestZone.label, highestZone.latitude, highestZone.longitude)}
              style={{
                textAlign: 'left',
                background: 'rgba(15, 23, 42, 0.78)',
                border: `1px solid ${getAQICategoryDetails(highestZone.aqi).color}55`,
                borderRadius: '12px',
                padding: '0.85rem 1rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem'
              }}
            >
              <div>
                <div style={{ fontSize: '0.72rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Most Polluted Nearby Zone
                </div>
                <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#f8fafc', marginTop: '2px' }}>
                  {highestZone.label}
                </div>
                <div style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>
                  Main Pollutant: {highestZone.dominantPollutant || 'PM2.5'}
                </div>
              </div>
              <span style={{
                background: getAQICategoryDetails(highestZone.aqi).color,
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '0.9rem',
                padding: '0.35rem 0.75rem',
                borderRadius: '999px',
                whiteSpace: 'nowrap'
              }}>
                AQI {highestZone.aqi}
              </span>
            </button>

            {cleanestZone && (
              <button
                type="button"
                onClick={() => selectCity(cleanestZone.label, cleanestZone.latitude, cleanestZone.longitude)}
                style={{
                  textAlign: 'left',
                  background: 'rgba(15, 23, 42, 0.78)',
                  border: `1px solid ${getAQICategoryDetails(cleanestZone.aqi).color}55`,
                  borderRadius: '12px',
                  padding: '0.85rem 1rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem'
                }}
              >
                <div>
                  <div style={{ fontSize: '0.72rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Cleanest Nearby Zone
                  </div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#f8fafc', marginTop: '2px' }}>
                    {cleanestZone.label}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>
                    Main Pollutant: {cleanestZone.dominantPollutant || 'PM2.5'}
                  </div>
                </div>
                <span style={{
                  background: getAQICategoryDetails(cleanestZone.aqi).color,
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '0.9rem',
                  padding: '0.35rem 0.75rem',
                  borderRadius: '999px',
                  whiteSpace: 'nowrap'
                }}>
                  AQI {cleanestZone.aqi}
                </span>
              </button>
            )}
          </div>
        )}

        {/* 3b. Satellite Pollutant Color Scale Card — shown when overlay is active */}
        {showPollutionLayer && satelliteData?.visualization?.palette?.length > 0 && (
          <div style={{
            marginTop: '1rem',
            background: 'rgba(10, 15, 29, 0.88)',
            border: '1px solid rgba(56, 189, 248, 0.3)',
            borderRadius: '14px',
            padding: '1rem 1.25rem',
            backdropFilter: 'blur(10px)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#38bdf8', display: 'inline-block' }} />
                <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#38bdf8' }}>
                  {satelliteData.pollutantName || selectedPollutant} — Satellite Color Scale
                </span>
              </div>
              <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                Source: {satelliteData.platform || 'Sentinel-5P'} · {satelliteData.sensor || 'TROPOMI'}
              </span>
            </div>

            {/* Gradient bar */}
            <div style={{ marginBottom: '0.5rem' }}>
              <div style={{
                height: '20px',
                borderRadius: '6px',
                background: `linear-gradient(to right, ${satelliteData.visualization.palette.map(s => s.color).join(', ')})`,
                border: '1px solid rgba(255,255,255,0.1)',
                marginBottom: '4px'
              }} />
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                {satelliteData.visualization.palette.map((stop, i) => (
                  <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: i === 0 ? 'flex-start' : i === satelliteData.visualization.palette.length - 1 ? 'flex-end' : 'center', flex: 1 }}>
                    <span style={{ width: '1px', height: '6px', background: 'rgba(255,255,255,0.3)', display: 'block', margin: '0 auto' }} />
                    <span style={{ fontSize: '10px', color: '#94a3b8', whiteSpace: 'nowrap', marginTop: '2px' }}>{stop.label?.split(' (')[0] || stop.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Color chip legend */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '0.5rem' }}>
              {satelliteData.visualization.palette.map((stop, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '5px', background: 'rgba(255,255,255,0.05)', borderRadius: '999px', padding: '3px 10px' }}>
                  <span style={{ width: '12px', height: '12px', borderRadius: '3px', background: stop.color, display: 'inline-block', flexShrink: 0 }} />
                  <span style={{ fontSize: '11px', color: '#cbd5e1' }}>{stop.label}</span>
                </div>
              ))}
            </div>

            <div style={{ marginTop: '0.75rem', fontSize: '0.78rem', color: '#64748b', borderTop: '1px solid rgba(255,255,255,0.07)', paddingTop: '0.5rem' }}>
              💡 <em>Transparent/striped areas on the map indicate cloud obstruction or orbital swath gaps between satellite passes — this is normal satellite behavior. Color-filled areas show real atmospheric {satelliteData.pollutant || 'NO₂'} concentration.</em>
            </div>
          </div>
        )}

        {/* 4. Air Pollution Information Card Below the Map */}
        <div className="glass-card" style={{ marginTop: '1.5rem', padding: '1.75rem' }}>

          {/* City Name and Live AQI Summary */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
            borderBottom: '1px solid var(--border-subtle)',
            paddingBottom: '1.25rem',
            marginBottom: '1.25rem'
          }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Air Quality in Selected Area
              </div>
              <h2 style={{
                fontSize: '1.6rem',
                fontWeight: 800,
                margin: '3px 0 0',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <MapPin size={22} color="#38bdf8" />
                {currentCityName}
              </h2>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                Main Pollutant: <strong style={{ color: '#f8fafc' }}>{dominantPollutant}</strong>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Current AQI
                </div>
                <div style={{
                  fontSize: '2.4rem',
                  fontWeight: 800,
                  color: currentAQI !== null ? categoryDetails.color : '#94a3b8',
                  lineHeight: 1,
                  marginTop: '2px'
                }}>
                  {currentAQI !== null ? currentAQI : '--'}
                </div>
              </div>

              <div style={{
                background: currentAQI !== null ? `${categoryDetails.color}15` : 'rgba(255, 255, 255, 0.05)',
                border: `1px solid ${currentAQI !== null ? categoryDetails.color : 'rgba(255,255,255,0.1)'}`,
                color: currentAQI !== null ? categoryDetails.color : '#94a3b8',
                padding: '0.6rem 1.1rem',
                borderRadius: '12px',
                fontWeight: 700,
                fontSize: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <Activity size={18} />
                {currentCategory}
              </div>
            </div>
          </div>

          {/* Short, Understandable Explanation of Current Air Quality */}
          <div style={{ marginBottom: '1.25rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc', marginBottom: '0.4rem' }}>
              What This Means
            </h3>
            <p style={{
              fontSize: '0.95rem',
              color: 'var(--text-secondary)',
              margin: 0,
              lineHeight: 1.6
            }}>
              {explanationMessage}
            </p>
          </div>

          {/* Simple Explanation of Satellite Imagery vs Ground-Level Air Quality */}
          <div style={{
            background: 'rgba(2, 6, 23, 0.55)',
            border: '1px solid rgba(56, 189, 248, 0.2)',
            borderRadius: '12px',
            padding: '1rem 1.25rem',
            fontSize: '0.88rem',
            color: '#cbd5e1',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '12px'
          }}>
            <Info size={19} color="#38bdf8" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div style={{ lineHeight: 1.55 }}>
              <strong style={{ color: '#38bdf8' }}>About Satellite Imagery & Air Quality: </strong>
              The photographic satellite map above shows the geographical surface, buildings, and terrain of {currentCityName}.
              Because microscopic air pollutants (such as PM2.5 particles) are invisible in standard photographs,
              the air quality numbers shown here are measured by ground-level monitoring stations at breathing height.

              {hasSatellitePollutionData ? (
                <div style={{ marginTop: '6px', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle2 size={14} color="#10b981" />
                  <span>
                    Genuine Sentinel-5P satellite scans are available for this area. Turn on the overlay checkbox above to see regional atmospheric nitrogen dioxide (NO₂) patterns.
                  </span>
                </div>
              ) : (
                <div style={{ marginTop: '6px', color: '#94a3b8' }}>
                  🛰️ <em>Satellite-based atmospheric scan data is currently not available for this pass; ground monitoring stations provide the active AQI readings above.</em>
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
