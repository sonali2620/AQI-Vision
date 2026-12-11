import React from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, ReferenceLine, Cell } from 'recharts';

export default function SHAPWaterfallChart({ baseValue = 163.4, predictedValue, topPositive = [], topNegative = [] }) {
  // Combine factors and calculate relative impact
  const allFactors = [
    ...topPositive.map(f => ({ ...f, type: 'positive' })),
    ...topNegative.map(f => ({ ...f, type: 'negative' }))
  ].sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact)).slice(0, 8);

  const chartData = allFactors.map(f => ({
    name: f.label || f.feature,
    impact: f.impact,
    actual: f.actual_value,
    type: f.type
  }));

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div style={{
          background: 'rgba(15, 23, 42, 0.95)',
          border: '1px solid var(--border-subtle)',
          padding: '0.75rem 1rem',
          borderRadius: '0.5rem',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)',
          fontSize: '0.85rem'
        }}>
          <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
            {data.name}
          </div>
          <div style={{ color: data.impact > 0 ? '#f87171' : '#34d399', fontWeight: 600 }}>
            SHAP Value: {data.impact > 0 ? `+${data.impact}` : data.impact} AQI Points
          </div>
          {data.actual !== undefined && data.actual !== null && (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.2rem' }}>
              Feature Input: {data.actual}
            </div>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div style={{ width: '100%', height: '320px', marginTop: '1rem' }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          layout="vertical"
          data={chartData}
          margin={{ top: 10, right: 20, left: 8, bottom: 10 }}
        >
          <XAxis type="number" stroke="var(--text-muted)" fontSize={12} tickLine={false} />
          <YAxis
            type="category"
            dataKey="name"
            stroke="var(--text-secondary)"
            fontSize={12}
            tickLine={false}
            width={105}
          />
          <Tooltip content={<CustomTooltip />} />
          <ReferenceLine x={0} stroke="rgba(255, 255, 255, 0.2)" strokeWidth={1.5} />
          <Bar dataKey="impact" radius={[4, 4, 4, 4]}>
            {chartData.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={entry.impact > 0 ? '#ef4444' : '#10b981'}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
