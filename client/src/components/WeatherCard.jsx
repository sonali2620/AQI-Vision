import React from 'react';
import { Thermometer, Droplets, Wind, Gauge, CloudSun } from 'lucide-react';

export default function WeatherCard({ weather }) {
  if (!weather) {
    return (
      <div className="glass-card" style={{ textAlign: 'center', padding: '2rem' }}>
        <CloudSun size={32} color="var(--text-muted)" style={{ margin: '0 auto 0.5rem' }} />
        <div style={{ color: 'var(--text-muted)' }}>Weather data loading...</div>
      </div>
    );
  }

  const tempStr = weather.temperature !== null && weather.temperature !== undefined
    ? `${Number(weather.temperature).toFixed(1)}°C`
    : 'N/A';

  const feelsStr = weather.feelsLike !== null && weather.feelsLike !== undefined
    ? `${Number(weather.feelsLike).toFixed(1)}°C`
    : 'N/A';

  const humidityStr = weather.humidity !== null && weather.humidity !== undefined
    ? `${weather.humidity}%`
    : 'N/A';

  const windStr = weather.windSpeed !== null && weather.windSpeed !== undefined
    ? `${weather.windSpeed} km/h`
    : 'N/A';

  const pressureStr = weather.pressure !== null && weather.pressure !== undefined
    ? `${weather.pressure} hPa`
    : 'N/A';

  return (
    <div className="glass-card" style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
            Atmospheric Conditions
          </div>
          <span style={{
            fontSize: '0.75rem',
            padding: '0.2rem 0.6rem',
            borderRadius: '9999px',
            background: 'rgba(56, 189, 248, 0.1)',
            color: '#38bdf8',
            border: '1px solid rgba(56, 189, 248, 0.25)'
          }}>
            {weather.condition || 'Clear Sky'}
          </span>
        </div>

        {/* Primary Temperature & City */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', margin: '0.5rem 0 1.5rem' }}>
          <div style={{
            fontFamily: 'var(--font-heading)',
            fontSize: '3.25rem',
            fontWeight: 800,
            lineHeight: 1,
            color: 'var(--text-primary)'
          }}>
            {tempStr}
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
            Feels like <strong style={{ color: 'var(--text-secondary)' }}>{feelsStr}</strong><br />
            <span style={{ color: '#38bdf8', fontWeight: 600 }}>{weather.location?.city || 'Selected Location'}</span>
          </div>
        </div>

        {/* Weather Metrics Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))', gap: '0.85rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', background: 'rgba(255, 255, 255, 0.03)', padding: '0.6rem 0.8rem', borderRadius: '0.5rem' }}>
            <Droplets size={18} color="#38bdf8" />
            <div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Humidity</div>
              <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{humidityStr}</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', background: 'rgba(255, 255, 255, 0.03)', padding: '0.6rem 0.8rem', borderRadius: '0.5rem' }}>
            <Wind size={18} color="#34d399" />
            <div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Wind Speed</div>
              <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{windStr}</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', background: 'rgba(255, 255, 255, 0.03)', padding: '0.6rem 0.8rem', borderRadius: '0.5rem' }}>
            <Gauge size={18} color="#f59e0b" />
            <div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Pressure</div>
              <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{pressureStr}</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', background: 'rgba(255, 255, 255, 0.03)', padding: '0.6rem 0.8rem', borderRadius: '0.5rem' }}>
            <Thermometer size={18} color="#f87171" />
            <div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Apparent</div>
              <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{feelsStr}</div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '1.25rem' }}>
        Meteorological factors directly modulate particulate suspension and atmospheric dispersion.
      </div>
    </div>
  );
}
