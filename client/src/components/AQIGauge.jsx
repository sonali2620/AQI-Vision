import React from 'react';
import { getAQICategoryDetails } from '../utils/aqiStandards';

export default function AQIGauge({ aqi = 0, category = 'Good', dominantPollutant = 'PM2.5', timestamp }) {
  const cat = getAQICategoryDetails(aqi);
  const percentage = Math.min(100, Math.max(0, (aqi / 500) * 100));

  return (
    <div className="glass-card-elevated" style={{ textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
      {/* Glow background accent */}
      <div style={{
        position: 'absolute',
        top: '-40px',
        left: '50%',
        transform: 'translateX(-50%)',
        width: '220px',
        height: '220px',
        background: `radial-gradient(circle, ${cat.color}25 0%, transparent 70%)`,
        filter: 'blur(30px)',
        zIndex: 0,
        pointerEvents: 'none'
      }} />

      <div style={{ position: 'relative', zIndex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
            Air Quality Index (AQI)
          </div>
          <span className={`badge ${cat.bgClass}`}>
            {category || cat.label}
          </span>
        </div>

        {/* Central Metric */}
        <div style={{ margin: '1rem 0' }}>
          <div style={{
            fontFamily: 'var(--font-heading)',
            fontSize: '5rem',
            fontWeight: 800,
            lineHeight: 1,
            color: cat.color,
            textShadow: `0 0 35px ${cat.color}40`
          }}>
            {Math.round(aqi)}
          </div>
          <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.5rem', fontWeight: 500 }}>
            CPCB AQI Scale (0–500)
          </div>
        </div>

        {/* Meter Bar */}
        <div style={{
          width: '100%',
          height: '10px',
          background: 'rgba(255, 255, 255, 0.08)',
          borderRadius: '5px',
          overflow: 'hidden',
          margin: '1.5rem 0 1rem',
          position: 'relative'
        }}>
          <div style={{
            width: `${percentage}%`,
            height: '100%',
            background: cat.color,
            borderRadius: '5px',
            boxShadow: `0 0 12px ${cat.color}`,
            transition: 'width 0.8s ease-in-out'
          }} />
        </div>

        {/* Details Footer */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          <div>
            Dominant Pollutant: <strong style={{ color: 'var(--text-primary)' }}>{dominantPollutant || 'PM2.5'}</strong>
          </div>
          {timestamp && (
            <div>
              Updated: {new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
