import React from 'react';
import { POLLUTANT_METRICS } from '../utils/aqiStandards';

export default function PollutantCard({ pollutantKey, value, subIndex }) {
  const meta = POLLUTANT_METRICS[pollutantKey.toLowerCase()] || {
    name: pollutantKey.toUpperCase(),
    label: 'Pollutant',
    unit: 'µg/m³',
    safeLimit: 100,
    desc: 'Atmospheric pollutant concentration'
  };

  const isAvailable = value !== null && value !== undefined && !isNaN(Number(value));
  const numericVal = isAvailable ? Number(value) : null;
  const ratio = isAvailable ? (numericVal / meta.safeLimit) * 100 : 0;
  const isElevated = isAvailable && numericVal > meta.safeLimit;

  return (
    <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
          <div>
            <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: '1.25rem', color: 'var(--text-primary)' }}>
              {meta.name}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              {meta.label}
            </div>
          </div>
          {subIndex !== undefined && subIndex !== null ? (
            <span style={{
              fontSize: '0.75rem',
              fontWeight: 700,
              padding: '0.2rem 0.5rem',
              borderRadius: '6px',
              background: isElevated ? 'rgba(239, 68, 68, 0.15)' : 'rgba(56, 189, 248, 0.15)',
              color: isElevated ? '#f87171' : '#38bdf8',
              border: `1px solid ${isElevated ? 'rgba(239, 68, 68, 0.3)' : 'rgba(56, 189, 248, 0.3)'}`
            }}>
              Sub-Index: {subIndex}
            </span>
          ) : (
            <span style={{
              fontSize: '0.75rem',
              padding: '0.2rem 0.5rem',
              borderRadius: '6px',
              background: 'rgba(255, 255, 255, 0.05)',
              color: 'var(--text-muted)'
            }}>
              Sub-Index: N/A
            </span>
          )}
        </div>

        {/* Value and Unit */}
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.35rem', margin: '0.5rem 0' }}>
          <span style={{
            fontFamily: 'var(--font-heading)',
            fontSize: '2rem',
            fontWeight: 700,
            color: isAvailable ? (isElevated ? '#f97316' : 'var(--text-primary)') : 'var(--text-muted)'
          }}>
            {isAvailable ? numericVal.toFixed(1) : 'N/A'}
          </span>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            {meta.unit}
          </span>
        </div>

        {/* Benchmark progress bar */}
        <div style={{ margin: '0.75rem 0 0.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
            <span>Limit: {meta.safeLimit} {meta.unit}</span>
            <span style={{ color: isAvailable ? (isElevated ? '#f87171' : '#34d399') : 'var(--text-muted)' }}>
              {isAvailable ? `${ratio.toFixed(0)}%` : 'No data'}
            </span>
          </div>
          <div style={{ width: '100%', height: '6px', background: 'rgba(255, 255, 255, 0.08)', borderRadius: '3px', overflow: 'hidden' }}>
            <div style={{
              width: `${Math.min(100, ratio)}%`,
              height: '100%',
              background: isElevated ? '#ef4444' : '#10b981',
              borderRadius: '3px'
            }} />
          </div>
        </div>
      </div>

      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.75rem', lineHeight: 1.4 }}>
        {meta.desc}
      </div>
    </div>
  );
}
