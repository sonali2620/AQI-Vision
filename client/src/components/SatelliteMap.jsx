import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { AQI_CATEGORIES, getAQICategoryDetails } from '../utils/aqiStandards';

// Fix Leaflet default icon path issues in Vite/Webpack
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png'
});

const AQI_LEGEND_ITEMS = [
  { ...AQI_CATEGORIES.GOOD, shortRange: '0–50' },
  { ...AQI_CATEGORIES.SATISFACTORY, shortRange: '51–100' },
  { ...AQI_CATEGORIES.MODERATE, shortRange: '101–200' },
  { ...AQI_CATEGORIES.POOR, shortRange: '201–300' },
  { ...AQI_CATEGORIES.VERY_POOR, shortRange: '301–400' },
  { ...AQI_CATEGORIES.SEVERE, shortRange: '401+' }
];

function buildZonePopupHtml(zone, cat) {
  const p = zone.pollutants || {};
  const metrics = [
    p.pm25 !== null && p.pm25 !== undefined ? `PM2.5: <strong>${p.pm25}</strong> µg/m³` : null,
    p.pm10 !== null && p.pm10 !== undefined ? `PM10: <strong>${p.pm10}</strong> µg/m³` : null,
    p.no2 !== null && p.no2 !== undefined ? `NO₂: <strong>${p.no2}</strong> µg/m³` : null,
    p.so2 !== null && p.so2 !== undefined ? `SO₂: <strong>${p.so2}</strong> µg/m³` : null
  ].filter(Boolean);

  return `
    <div style="font-family: inherit; font-size: 12.5px; line-height: 1.45; color: #0f172a; min-width: 175px;">
      <div style="font-weight: 700; font-size: 13.5px; margin-bottom: 4px; color: #0f172a;">
        ${zone.label || 'Monitoring Zone'}
      </div>
      <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 6px;">
        <span style="display: inline-block; padding: 2px 8px; border-radius: 999px; font-weight: 700; font-size: 12px; color: #fff; background: ${cat.color};">
          AQI ${zone.aqi} · ${zone.category || cat.label}
        </span>
      </div>
      <div style="font-size: 11.5px; color: #475569; margin-bottom: 4px;">
        Main Pollutant: <strong>${zone.dominantPollutant || 'PM2.5'}</strong>
      </div>
      ${metrics.length > 0 ? `<div style="font-size: 11px; color: #334155; border-top: 1px solid #e2e8f0; padding-top: 4px;">${metrics.join(' &middot; ')}</div>` : ''}
    </div>
  `;
}

export default function SatelliteMap({
  city = 'Selected Location',
  latitude = 18.5204,
  longitude = 73.8567,
  mapType = 'satellite', // 'satellite' | 'normal'
  showColorZones = true,
  aqiZones = [],
  liveAQIData = null,
  showPollutionLayer = false,
  observationData = null,
  onLocationSelect = null
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const baseTileLayerRef = useRef(null);
  const satelliteOverlayLayerRef = useRef(null);
  const zonesLayerGroupRef = useRef(null);
  const markerRef = useRef(null);
  const prevShowPollutionRef = useRef(showPollutionLayer);

  // High-resolution tile providers:
  // - Satellite: Genuine Esri World Imagery (high resolution photographic view of selected city & surroundings)
  // - Normal: OpenStreetMap (clean road & street map)
  const TILE_PROVIDERS = {
    satellite: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and GIS User Community',
      maxZoom: 18,
      subdomains: ''
    },
    normal: {
      url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
      subdomains: 'abc'
    }
  };

  // 1. Initialize Leaflet Map centered on the selected city with metro-scale zoom level 10
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const safeLat = typeof latitude === 'number' && !isNaN(latitude) ? latitude : 18.5204;
    const safeLng = typeof longitude === 'number' && !isNaN(longitude) ? longitude : 73.8567;

    const map = L.map(mapContainerRef.current, {
      center: [safeLat, safeLng],
      zoom: 10, // Metro-scale zoom so both the city center and surrounding color-coded pollution zones fit on screen
      minZoom: 3,
      maxZoom: 18,
      zoomControl: true
    });

    // Dedicated pane for color-coded AQI pollution zones (between base tiles at 200 and satellite raster at 350)
    if (!map.getPane('aqiZonesPane')) {
      const zonesPane = map.createPane('aqiZonesPane');
      zonesPane.style.zIndex = '330';
    }

    // Dedicated pane for optional atmospheric satellite overlay (between zones at 330 and markers at 600)
    if (!map.getPane('satellitePane')) {
      const pane = map.createPane('satellitePane');
      pane.style.zIndex = '350';
      pane.style.pointerEvents = 'none';
    }

    // Add Base Tile Layer (defaults to genuine Esri World Imagery satellite view)
    const provider = TILE_PROVIDERS[mapType] || TILE_PROVIDERS.satellite;
    const baseTile = L.tileLayer(provider.url, {
      attribution: provider.attribution,
      subdomains: provider.subdomains,
      maxZoom: provider.maxZoom
    });
    baseTile.addTo(map);
    baseTileLayerRef.current = baseTile;

    // Layer group for color-coded pollution zones
    zonesLayerGroupRef.current = L.layerGroup().addTo(map);

    // Custom pulsing pin for the selected location
    const customIcon = L.divIcon({
      className: 'custom-satellite-pin',
      html: `
        <div style="position: relative; width: 30px; height: 30px; transform: translate(-7px, -15px);">
          <div style="position: absolute; inset: 0; border-radius: 50%; background: rgba(56, 189, 248, 0.45); animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
          <div style="position: absolute; top: 4px; left: 4px; width: 22px; height: 22px; border-radius: 50%; background: #0284c7; border: 2.5px solid #ffffff; box-shadow: 0 0 14px rgba(56, 189, 248, 0.9); display: flex; align-items: center; justify-content: center;">
            <div style="width: 6px; height: 6px; border-radius: 50%; background: #ffffff;"></div>
          </div>
        </div>
      `,
      iconSize: [30, 30],
      iconAnchor: [15, 15]
    });

    const marker = L.marker([safeLat, safeLng], { icon: customIcon }).addTo(map);
    marker.bindPopup(`
      <div style="font-family: inherit; font-size: 13px; line-height: 1.4; color: #0f172a; text-align: center; min-width: 140px;">
        <strong style="font-size: 14px; color: #0284c7;">${city}</strong><br/>
        <span style="font-size: 11px; color: #64748b;">Selected Area (${safeLat.toFixed(2)}°, ${safeLng.toFixed(2)}°)</span>
      </div>
    `);
    markerRef.current = marker;

    // Optional user click on map to inspect coordinates
    map.on('click', (e) => {
      if (onLocationSelect) {
        onLocationSelect(e.latlng.lat, e.latlng.lng);
      }
    });

    mapInstanceRef.current = map;

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // 2. Automatically update map center & marker when the selected location changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (typeof latitude !== 'number' || isNaN(latitude) || typeof longitude !== 'number' || isNaN(longitude)) {
      return;
    }

    const currentZoom = map.getZoom();
    const targetZoom = showPollutionLayer
      ? Math.min(currentZoom, 7)
      : (currentZoom < 9 || currentZoom > 14 ? 10 : currentZoom);
    map.flyTo([latitude, longitude], targetZoom, { duration: 1.0 });

    if (markerRef.current) {
      markerRef.current.setLatLng([latitude, longitude]);
      markerRef.current.setPopupContent(`
        <div style="font-family: inherit; font-size: 13px; line-height: 1.4; color: #0f172a; text-align: center; min-width: 140px;">
          <strong style="font-size: 14px; color: #0284c7;">${city}</strong><br/>
          <span style="font-size: 11px; color: #64748b;">Selected Area (${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°)</span>
        </div>
      `);
    }
  }, [latitude, longitude, city]);

  // 3. Switch between Satellite View (Esri) and Normal Map (OpenStreetMap)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (baseTileLayerRef.current) {
      map.removeLayer(baseTileLayerRef.current);
      baseTileLayerRef.current = null;
    }

    const provider = TILE_PROVIDERS[mapType] || TILE_PROVIDERS.satellite;
    const newBaseTile = L.tileLayer(provider.url, {
      attribution: provider.attribution,
      subdomains: provider.subdomains,
      maxZoom: provider.maxZoom
    });
    newBaseTile.addTo(map);
    baseTileLayerRef.current = newBaseTile;
  }, [mapType]);

  // 4. Render Color-Coded AQI Pollution Zones so users can immediately identify polluted areas
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = zonesLayerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    if (!showColorZones) return;

    const zonesToRender =
      Array.isArray(aqiZones) && aqiZones.length > 0
        ? aqiZones
        : liveAQIData && liveAQIData.aqi !== null && liveAQIData.aqi !== undefined
          ? [
              {
                id: 'center',
                label: city,
                latitude,
                longitude,
                isCenter: true,
                aqi: liveAQIData.aqi,
                category: liveAQIData.category,
                dominantPollutant: liveAQIData.dominantPollutant,
                pollutants: liveAQIData.pollutants
              }
            ]
          : [];

    zonesToRender.forEach((zone) => {
      if (
        zone.aqi === null ||
        zone.aqi === undefined ||
        typeof zone.latitude !== 'number' ||
        typeof zone.longitude !== 'number'
      ) {
        return;
      }

      const cat = getAQICategoryDetails(zone.aqi);
      // Higher AQI zones get slightly stronger opacity so pollution hotspots stand out immediately
      const fillOpacity = zone.aqi > 200 ? 0.44 : zone.aqi > 100 ? 0.35 : 0.26;
      const radiusMeters = zone.isCenter ? 6800 : 6200;

      const circle = L.circle([zone.latitude, zone.longitude], {
        pane: 'aqiZonesPane',
        radius: radiusMeters,
        color: cat.color,
        weight: zone.isCenter ? 2.5 : 1.5,
        opacity: 0.85,
        fillColor: cat.color,
        fillOpacity
      });

      const popupHtml = buildZonePopupHtml(zone, cat);
      circle.bindPopup(popupHtml);
      circle.addTo(group);

      // Compact AQI color badge at each sector so users can scan levels at a glance
      const yOffset = zone.isCenter ? 22 : 0;
      const badgeIcon = L.divIcon({
        className: 'aqi-zone-badge',
        html: `
          <div style="transform: translate(-50%, calc(-50% + ${yOffset}px)); display: inline-flex; align-items: center; gap: 4px; background: rgba(15, 23, 42, 0.9); border: 1.5px solid ${cat.color}; border-radius: 999px; padding: 2px 7px; box-shadow: 0 2px 8px rgba(0,0,0,0.45); white-space: nowrap; cursor: pointer;">
            <span style="width: 7px; height: 7px; border-radius: 50%; background: ${cat.color}; display: inline-block;"></span>
            <span style="color: #f8fafc; font-size: 11px; font-weight: 700;">${zone.aqi}</span>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0]
      });

      const badgeMarker = L.marker([zone.latitude, zone.longitude], {
        icon: badgeIcon,
        zIndexOffset: zone.isCenter ? 200 : 100
      });
      badgeMarker.bindPopup(popupHtml);
      badgeMarker.addTo(group);
    });
  }, [showColorZones, aqiZones, liveAQIData, latitude, longitude, city]);

  // 5. Handle optional genuine satellite atmospheric pollution overlay (Sentinel-5P / MODIS)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (satelliteOverlayLayerRef.current) {
      map.removeLayer(satelliteOverlayLayerRef.current);
      satelliteOverlayLayerRef.current = null;
    }

    if (showPollutionLayer && observationData?.visualization?.tileUrlTemplate) {
      const tileUrl = observationData.visualization.tileUrlTemplate;
      const maxNative = observationData.visualization.maxZoomLevel || 6;
      const overlayLayer = L.tileLayer(tileUrl, {
        pane: 'satellitePane',
        opacity: 0.72,
        tileSize: 256,
        maxNativeZoom: maxNative,
        maxZoom: 18,
        attribution: 'Atmospheric Scan &copy; <a href="https://earthdata.nasa.gov/gibs">NASA EOSDIS GIBS</a> / <a href="https://sentinels.copernicus.eu/">ESA Copernicus Sentinel-5P</a>'
      });
      overlayLayer.addTo(map);
      satelliteOverlayLayerRef.current = overlayLayer;
    }

    // Smoothly zoom to regional scale when toggling satellite overlay on so native tiles render clearly
    if (prevShowPollutionRef.current !== showPollutionLayer) {
      prevShowPollutionRef.current = showPollutionLayer;
      if (showPollutionLayer && map.getZoom() > 7) {
        map.flyTo(map.getCenter(), 6, { duration: 0.8 });
      } else if (!showPollutionLayer && map.getZoom() < 9 && typeof latitude === 'number' && typeof longitude === 'number') {
        map.flyTo([latitude, longitude], 10, { duration: 0.8 });
      }
    }
  }, [showPollutionLayer, observationData]);

  const satPalette = observationData?.visualization?.palette || [];

  return (
    <div style={{
      position: 'relative',
      width: '100%',
      height: 'clamp(340px, 56vh, 520px)',
      borderRadius: '16px',
      overflow: 'hidden',
      border: '1px solid var(--border-subtle, rgba(255, 255, 255, 0.1))',
      boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45)'
    }}>
      {/* Leaflet Map Canvas */}
      <div ref={mapContainerRef} style={{ width: '100%', height: '100%', background: '#0a0f1d' }} />

      {/* Top-right indicator when atmospheric satellite overlay is active */}
      {showPollutionLayer && observationData?.visualization?.tileUrlTemplate && (
        <div style={{
          position: 'absolute',
          top: '14px',
          right: '14px',
          zIndex: 400,
          background: 'rgba(10, 15, 29, 0.88)',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(56, 189, 248, 0.3)',
          borderRadius: '8px',
          padding: '6px 12px',
          fontSize: '12px',
          fontWeight: 600,
          color: '#38bdf8',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.3)'
        }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#38bdf8', display: 'inline-block' }}></span>
          {observationData.pollutantName || 'Satellite Pollution Overlay'} Active
        </div>
      )}

      {/* Floating Color Legend so users can easily identify polluted areas */}
      {(showColorZones || (showPollutionLayer && satPalette.length > 0)) && (
        <div style={{
          position: 'absolute',
          bottom: '28px',
          left: '12px',
          zIndex: 400,
          background: 'rgba(10, 15, 29, 0.9)',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          borderRadius: '10px',
          padding: '8px 12px',
          maxWidth: 'calc(100% - 24px)',
          maxHeight: '135px',
          overflowY: 'auto',
          boxShadow: '0 6px 18px rgba(0, 0, 0, 0.45)',
          fontSize: '11px',
          color: '#e2e8f0'
        }}>
          {showColorZones && (
            <div>
              <div style={{ fontWeight: 700, color: '#f8fafc', marginBottom: '5px', fontSize: '11px' }}>
                AQI Pollution Level (Zones)
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {AQI_LEGEND_ITEMS.map((item) => (
                  <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '3px',
                      background: item.color,
                      display: 'inline-block',
                      flexShrink: 0
                    }} />
                    <span style={{ color: '#cbd5e1' }}>
                      {item.label} <span style={{ color: '#94a3b8' }}>({item.shortRange})</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {showPollutionLayer && satPalette.length > 0 && (
            <div style={{ marginTop: showColorZones ? '7px' : 0, paddingTop: showColorZones ? '6px' : 0, borderTop: showColorZones ? '1px solid rgba(255,255,255,0.1)' : 'none' }}>
              <div style={{ fontWeight: 700, color: '#38bdf8', marginBottom: '4px', fontSize: '11px' }}>
                Satellite Layer ({observationData?.pollutant || 'NO2'})
              </div>
              {/* Gradient bar */}
              <div style={{
                height: '10px',
                borderRadius: '4px',
                background: `linear-gradient(to right, ${satPalette.map(s => s.color).join(', ')})`,
                marginBottom: '3px',
                border: '1px solid rgba(255,255,255,0.1)'
              }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', color: '#64748b', marginBottom: '3px' }}>
                <span>Low</span>
                <span>High</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                {satPalette.map((stop) => (
                  <div key={stop.value} style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                    <span style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '2px',
                      background: stop.color,
                      display: 'inline-block',
                      flexShrink: 0
                    }} />
                    <span style={{ fontSize: '9px', color: '#94a3b8' }}>{stop.label?.split(' (')[0] || stop.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
