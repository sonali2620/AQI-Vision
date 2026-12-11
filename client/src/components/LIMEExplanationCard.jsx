import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  Cell
} from 'recharts';
import {
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  Layers,
  Info,
  ShieldAlert,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Activity,
  Compass,
  AlertCircle,
  Eye,
  CheckCircle2
} from 'lucide-react';

import {
  getFeatureInfo,
  calculateInfluenceStrength,
  generatePredictionSummary,
  generateWhatDoesThisMean,
  resolveActualMeasurement
} from '../utils/featureDictionary';
import { getAQICategoryDetails } from '../utils/aqiStandards';

export default function LIMEExplanationCard({
  limeValues = [],
  topPositive = [],
  topNegative = [],
  dominantFeature = '',
  summaryText = '',
  predictedAQI = null,
  predictedCategory = '',
  forecastHorizon = '24-hour',
  cityName = '',
  actualValues = null,
  shapContributors = []
}) {
  // State for expandable technical details section (Requirement 8)
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);
  // Active feature tooltip modal/popover state
  const [activeTooltip, setActiveTooltip] = useState(null);

  // Fallback for predictedAQI if not passed directly but present in summaryText or items
  const resolvedAQI = useMemo(() => {
    if (predictedAQI !== null && predictedAQI !== undefined && !isNaN(Number(predictedAQI))) {
      return Number(predictedAQI);
    }
    // Attempt parsing from summaryText if needed (e.g. "predicted AQI of 169.0")
    if (summaryText) {
      const match = summaryText.match(/AQI of ([\d.]+)/i);
      if (match) return Number(match[1]);
    }
    return 100; // safe fallback
  }, [predictedAQI, summaryText]);

  // Resolve category details dynamically
  const categoryDetails = useMemo(() => {
    return getAQICategoryDetails(resolvedAQI);
  }, [resolvedAQI]);

  const resolvedCategory = predictedCategory || categoryDetails.label;

  // Build unified map of actual measured values (no fabricated numbers)
  const combinedActualValues = useMemo(() => {
    const map = {};
    if (actualValues && typeof actualValues === 'object') {
      Object.entries(actualValues).forEach(([k, v]) => {
        if (v !== undefined && v !== null && !isNaN(Number(v))) {
          map[k.toLowerCase()] = Number(v);
        }
      });
    }
    if (Array.isArray(shapContributors)) {
      shapContributors.forEach(c => {
        if (
          c &&
          c.feature &&
          c.actual_value !== undefined &&
          c.actual_value !== null &&
          !isNaN(Number(c.actual_value))
        ) {
          map[c.feature.toLowerCase()] = Number(c.actual_value);
        }
      });
    }
    return map;
  }, [actualValues, shapContributors]);

  // Calculate maximum absolute LIME value for normalized strength calculation
  const maxAbsWeight = useMemo(() => {
    const all = [
      ...(limeValues || []),
      ...(topPositive || []),
      ...(topNegative || [])
    ];
    if (all.length === 0) return 0;
    return Math.max(...all.map(item => Math.abs(Number(item.value) || 0)));
  }, [limeValues, topPositive, topNegative]);

  // Generate Section 1 Prediction Summary
  const predictionSummary = useMemo(() => {
    return generatePredictionSummary({
      predictedAQI: resolvedAQI,
      predictedCategory: resolvedCategory,
      cityName,
      forecastHorizon
    });
  }, [resolvedAQI, resolvedCategory, cityName, forecastHorizon]);

  // Generate Section 6 "What Does This Mean for You?"
  const whatDoesThisMean = useMemo(() => {
    return generateWhatDoesThisMean({
      predictedAQI: resolvedAQI,
      predictedCategory: resolvedCategory,
      cityName,
      dominantFeature,
      positiveCount: (topPositive || []).length,
      negativeCount: (topNegative || []).length
    });
  }, [resolvedAQI, resolvedCategory, cityName, dominantFeature, topPositive, topNegative]);

  // Resolve dominant feature human information
  const dominantFeatureInfo = useMemo(() => {
    if (!dominantFeature) return null;
    return getFeatureInfo(dominantFeature);
  }, [dominantFeature]);

  // Technical chart data (Recharts vertical bar chart)
  const chartData = useMemo(() => {
    return (limeValues || [])
      .slice(0, 10)
      .map(item => ({
        name: item.rule || item.feature,
        feature: item.feature,
        friendlyName: getFeatureInfo(item.feature).label,
        rule: item.rule,
        value: Number(item.value),
        isPositive: Number(item.value) > 0
      }))
      .sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
  }, [limeValues]);

  // Technical chart custom tooltip
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div style={{
          background: 'rgba(15, 23, 42, 0.95)',
          border: '1px solid var(--border-subtle)',
          padding: '0.85rem 1.1rem',
          borderRadius: '0.6rem',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.6)',
          fontSize: '0.85rem',
          maxWidth: '340px'
        }}>
          <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
            {data.friendlyName}
          </div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginBottom: '0.3rem' }}>
            Technical Feature: <code style={{ color: '#38bdf8' }}>{data.feature}</code>
          </div>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', marginBottom: '0.4rem', wordBreak: 'break-word' }}>
            Decision Rule / Interval: <code>{data.rule}</code>
          </div>
          <div style={{
            color: data.value > 0 ? '#f87171' : '#34d399',
            fontWeight: 700,
            fontSize: '0.9rem'
          }}>
            LIME Weight: {data.value > 0 ? `+${data.value.toFixed(4)}` : data.value.toFixed(4)} AQI Points
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="glass-card-elevated" style={{ marginTop: '2rem' }}>

      {/* ==================================================================== */}
      {/* 1. SIMPLE PREDICTION SUMMARY (Requirement 1)                         */}
      {/* ==================================================================== */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.8) 0%, rgba(15, 23, 42, 0.9) 100%)',
        border: '1px solid var(--border-subtle)',
        borderRadius: '1rem',
        padding: '1.5rem 1.75rem',
        marginBottom: '2rem',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.25)'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '1rem',
          flexWrap: 'wrap',
          marginBottom: '0.85rem'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
              <span className={`badge ${categoryDetails.bgClass}`} style={{ fontSize: '0.85rem' }}>
                <Sparkles size={14} />
                {resolvedCategory}
              </span>
              <span style={{
                fontSize: '0.75rem',
                color: 'var(--text-muted)',
                background: 'rgba(255, 255, 255, 0.05)',
                padding: '0.2rem 0.6rem',
                borderRadius: '0.4rem',
                border: '1px solid var(--border-subtle)'
              }}>
                {forecastHorizon} Forecast Horizon
              </span>
            </div>

            <h2 style={{
              fontSize: '1.75rem',
              fontWeight: 800,
              letterSpacing: '-0.02em',
              color: 'var(--text-primary)'
            }}>
              {predictionSummary.title}
            </h2>
          </div>

          {/* Dominant Feature Card with Human Label */}
          {dominantFeatureInfo && (
            <div style={{
              background: 'rgba(56, 189, 248, 0.08)',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              padding: '0.75rem 1.1rem',
              borderRadius: '0.75rem',
              textAlign: 'right',
              minWidth: '200px'
            }}>
              <div style={{
                fontSize: '0.7rem',
                color: '#38bdf8',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.05em'
              }}>
                Primary Influencing Factor
              </div>
              <div style={{
                fontSize: '1.05rem',
                fontWeight: 700,
                color: 'var(--text-primary)',
                marginTop: '0.2rem'
              }}>
                {dominantFeatureInfo.shortLabel}
              </div>
            </div>
          )}
        </div>

        <p style={{
          color: 'var(--text-secondary)',
          fontSize: '1rem',
          lineHeight: 1.7,
          maxWidth: '850px'
        }}>
          {predictionSummary.body}
        </p>
      </div>

      {/* ==================================================================== */}
      {/* 2. SECTION: "WHY IS THE AQI PREDICTED TO BE THIS LEVEL?" (Req 2 & 9)  */}
      {/* ==================================================================== */}
      <div style={{ marginBottom: '1.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.4rem' }}>
          <Activity size={20} color="#38bdf8" />
          <h2 style={{ fontSize: '1.45rem', fontWeight: 700, margin: 0 }}>
            Why is the AQI predicted to be this level?
          </h2>
        </div>
        <p style={{
          color: 'var(--text-secondary)',
          fontSize: '0.92rem',
          lineHeight: 1.6,
          maxWidth: '850px'
        }}>
          The AI model analyzes current pollutant readings, recent 3-day and 7-day averages, and past trends.
          Below is a human-readable breakdown of the factors shaping this specific forecast.
        </p>
      </div>

      {/* ==================================================================== */}
      {/* 3. TWO CLEAR SECTIONS: FACTORS INCREASING & DECREASING (Req 3, 4, 5)  */}
      {/* ==================================================================== */}
      <div className="grid-2" style={{ gap: '1.5rem', marginBottom: '2rem' }}>

        {/* ------------------------------------------------------------------ */}
        {/* A. FACTORS INCREASING THE PREDICTED AQI                            */}
        {/* ------------------------------------------------------------------ */}
        <div className="glass-card" style={{
          background: 'rgba(15, 23, 42, 0.65)',
          border: '1px solid rgba(239, 68, 68, 0.25)',
          display: 'flex',
          flexDirection: 'column'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            paddingBottom: '0.85rem',
            borderBottom: '1px solid rgba(239, 68, 68, 0.2)',
            marginBottom: '1rem'
          }}>
            <div style={{
              background: 'rgba(239, 68, 68, 0.15)',
              padding: '0.45rem',
              borderRadius: '0.5rem',
              color: '#f87171'
            }}>
              <ArrowUpRight size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.15rem', color: '#f87171', margin: 0, fontWeight: 700 }}>
                Factors Increasing the Predicted AQI
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.78rem', margin: '0.15rem 0 0' }}>
                Features contributing toward a higher AQI prediction (worsening air quality)
              </p>
            </div>
          </div>

          {topPositive && topPositive.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', flex: 1 }}>
              {topPositive.map((item, idx) => {
                const info = getFeatureInfo(item.feature);
                const strength = calculateInfluenceStrength(item.value, maxAbsWeight);
                const measurement = resolveActualMeasurement(item.feature, combinedActualValues);

                return (
                  <div
                    key={idx}
                    style={{
                      padding: '0.9rem 1rem',
                      background: 'rgba(239, 68, 68, 0.05)',
                      border: '1px solid rgba(239, 68, 68, 0.16)',
                      borderRadius: '0.65rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.45rem',
                      transition: 'all 0.2s'
                    }}
                  >
                    {/* Header Row: Friendly Name + Relative Strength Badge */}
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.75rem',
                      flexWrap: 'wrap'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <span style={{
                          fontWeight: 700,
                          color: 'var(--text-primary)',
                          fontSize: '0.92rem'
                        }}>
                          {info.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveTooltip(activeTooltip === item.feature ? null : item.feature)}
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            color: 'var(--text-muted)',
                            padding: '0.1rem',
                            display: 'inline-flex',
                            alignItems: 'center'
                          }}
                          title="Click to learn more about this factor"
                        >
                          <Info size={14} />
                        </button>
                      </div>

                      {/* Relative Strength Badge (Requirement 5) */}
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          padding: '0.2rem 0.55rem',
                          borderRadius: '9999px',
                          ...strength.badgeStyle
                        }}
                        title={`${strength.description} (indicates AI model weighting, not health risk)`}
                      >
                        {strength.label}
                      </span>
                    </div>

                    {/* Popover Description if clicked */}
                    {activeTooltip === item.feature && (
                      <div style={{
                        background: 'rgba(15, 23, 42, 0.95)',
                        border: '1px solid rgba(56, 189, 248, 0.3)',
                        borderRadius: '0.5rem',
                        padding: '0.6rem 0.8rem',
                        fontSize: '0.78rem',
                        color: 'var(--text-secondary)',
                        lineHeight: 1.5,
                        margin: '0.2rem 0'
                      }}>
                        {info.description}
                      </div>
                    )}

                    {/* Human Explanation Sentence (Requirement 3A) */}
                    <p style={{
                      color: 'var(--text-secondary)',
                      fontSize: '0.85rem',
                      lineHeight: 1.5,
                      margin: 0
                    }}>
                      {info.positiveSentence}
                    </p>

                    {/* Model Range Association (Requirement 4: No mathematical expressions) */}
                    <div style={{
                      fontSize: '0.78rem',
                      color: 'var(--text-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      marginTop: '0.15rem'
                    }}>
                      <span style={{ color: '#f87171', fontWeight: 600 }}>•</span>
                      <span>The value falls within a range associated with a higher model prediction.</span>
                    </div>

                    {/* Real Measured Value if available (Never invented) */}
                    {measurement && (
                      <div style={{
                        fontSize: '0.78rem',
                        color: '#7dd3fc',
                        background: 'rgba(56, 189, 248, 0.08)',
                        padding: '0.25rem 0.6rem',
                        borderRadius: '0.4rem',
                        width: 'fit-content',
                        marginTop: '0.15rem'
                      }}>
                        Actual measured reading: <strong>{measurement.formatted}</strong>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', margin: '1rem 0' }}>
              No positive contributors pushed the model's prediction higher for this sample.
            </p>
          )}
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* B. FACTORS DECREASING THE PREDICTED AQI                            */}
        {/* ------------------------------------------------------------------ */}
        <div className="glass-card" style={{
          background: 'rgba(15, 23, 42, 0.65)',
          border: '1px solid rgba(16, 185, 129, 0.25)',
          display: 'flex',
          flexDirection: 'column'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            paddingBottom: '0.85rem',
            borderBottom: '1px solid rgba(16, 185, 129, 0.2)',
            marginBottom: '1rem'
          }}>
            <div style={{
              background: 'rgba(16, 185, 129, 0.15)',
              padding: '0.45rem',
              borderRadius: '0.5rem',
              color: '#34d399'
            }}>
              <ArrowDownRight size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.15rem', color: '#34d399', margin: 0, fontWeight: 700 }}>
                Factors Decreasing the Predicted AQI
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.78rem', margin: '0.15rem 0 0' }}>
                Features pushing the model's prediction lower relative to its baseline
              </p>
            </div>
          </div>

          {topNegative && topNegative.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', flex: 1 }}>
              {topNegative.map((item, idx) => {
                const info = getFeatureInfo(item.feature);
                const strength = calculateInfluenceStrength(item.value, maxAbsWeight);
                const measurement = resolveActualMeasurement(item.feature, combinedActualValues);

                return (
                  <div
                    key={idx}
                    style={{
                      padding: '0.9rem 1rem',
                      background: 'rgba(16, 185, 129, 0.05)',
                      border: '1px solid rgba(16, 185, 129, 0.16)',
                      borderRadius: '0.65rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.45rem',
                      transition: 'all 0.2s'
                    }}
                  >
                    {/* Header Row: Friendly Name + Relative Strength Badge */}
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.75rem',
                      flexWrap: 'wrap'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <span style={{
                          fontWeight: 700,
                          color: 'var(--text-primary)',
                          fontSize: '0.92rem'
                        }}>
                          {info.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveTooltip(activeTooltip === item.feature ? null : item.feature)}
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            color: 'var(--text-muted)',
                            padding: '0.1rem',
                            display: 'inline-flex',
                            alignItems: 'center'
                          }}
                          title="Click to learn more about this factor"
                        >
                          <Info size={14} />
                        </button>
                      </div>

                      {/* Relative Strength Badge (Requirement 5) */}
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          padding: '0.2rem 0.55rem',
                          borderRadius: '9999px',
                          ...strength.badgeStyle
                        }}
                        title={`${strength.description} (indicates AI model weighting, not health risk)`}
                      >
                        {strength.label}
                      </span>
                    </div>

                    {/* Popover Description if clicked */}
                    {activeTooltip === item.feature && (
                      <div style={{
                        background: 'rgba(15, 23, 42, 0.95)',
                        border: '1px solid rgba(56, 189, 248, 0.3)',
                        borderRadius: '0.5rem',
                        padding: '0.6rem 0.8rem',
                        fontSize: '0.78rem',
                        color: 'var(--text-secondary)',
                        lineHeight: 1.5,
                        margin: '0.2rem 0'
                      }}>
                        {info.description}
                      </div>
                    )}

                    {/* Human Explanation Sentence (Requirement 3B) */}
                    <p style={{
                      color: 'var(--text-secondary)',
                      fontSize: '0.85rem',
                      lineHeight: 1.5,
                      margin: 0
                    }}>
                      {info.negativeSentence}
                    </p>

                    {/* Model Range Association (Requirement 4: No mathematical expressions) */}
                    <div style={{
                      fontSize: '0.78rem',
                      color: 'var(--text-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      marginTop: '0.15rem'
                    }}>
                      <span style={{ color: '#34d399', fontWeight: 600 }}>•</span>
                      <span>The value falls within a range associated with a lower model prediction.</span>
                    </div>

                    {/* Real Measured Value if available (Never invented) */}
                    {measurement && (
                      <div style={{
                        fontSize: '0.78rem',
                        color: '#7dd3fc',
                        background: 'rgba(56, 189, 248, 0.08)',
                        padding: '0.25rem 0.6rem',
                        borderRadius: '0.4rem',
                        width: 'fit-content',
                        marginTop: '0.15rem'
                      }}>
                        Actual measured reading: <strong>{measurement.formatted}</strong>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', margin: '1rem 0' }}>
              No negative contributors pushed the model's prediction lower for this sample.
            </p>
          )}

          {/* Model Explanation Disclaimer (Requirement 3 Critical Rule) */}
          <div style={{
            marginTop: '1.25rem',
            padding: '0.75rem 0.9rem',
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '0.5rem',
            fontSize: '0.78rem',
            color: 'var(--text-muted)',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.5rem'
          }}>
            <ShieldAlert size={16} color="#fbbf24" style={{ flexShrink: 0, marginTop: '0.1rem' }} />
            <span>
              <strong>Model Interpretation Note:</strong> These are AI model explanations relative to its baseline,
              not guaranteed real-world causes. A pollutant pushing the prediction lower does not mean it is safe or without health risks.
            </span>
          </div>
        </div>

      </div>

      {/* ==================================================================== */}
      {/* 4. DOCUMENTED INFLUENCE STRENGTH CALLOUT (Requirement 5)              */}
      {/* ==================================================================== */}
      <div style={{
        background: 'rgba(255, 255, 255, 0.02)',
        border: '1px solid var(--border-subtle)',
        borderRadius: '0.75rem',
        padding: '0.85rem 1.25rem',
        marginBottom: '2rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '1rem',
        flexWrap: 'wrap',
        fontSize: '0.82rem',
        color: 'var(--text-muted)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Info size={16} color="#38bdf8" />
          <span>
            <strong>Influence Strength Rule:</strong> Calculated relative to the maximum local feature impact in this explanation
            (Strong: ≥67% of max, Moderate: 33%–66%, Small: &lt;33%). These ratings reflect AI model weighting, not health-risk categories.
          </span>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 5. "WHAT DOES THIS MEAN FOR YOU?" SECTION (Requirement 6)            */}
      {/* ==================================================================== */}
      <div className="glass-card" style={{
        background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.7) 0%, rgba(15, 23, 42, 0.8) 100%)',
        border: '1px solid rgba(56, 189, 248, 0.25)',
        marginBottom: '2rem',
        padding: '1.5rem 1.75rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.85rem' }}>
          <Compass size={22} color="#38bdf8" />
          <h3 style={{ fontSize: '1.3rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
            What does this mean for you?
          </h3>
        </div>

        <p style={{
          color: 'var(--text-primary)',
          fontSize: '0.98rem',
          lineHeight: 1.7,
          marginBottom: '1rem'
        }}>
          {whatDoesThisMean.modelSummary}
        </p>

        {whatDoesThisMean.dominantSummary && (
          <div style={{
            background: 'rgba(56, 189, 248, 0.08)',
            border: '1px solid rgba(56, 189, 248, 0.2)',
            borderRadius: '0.65rem',
            padding: '0.85rem 1.1rem',
            marginBottom: '1rem',
            fontSize: '0.92rem',
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem'
          }}>
            <CheckCircle2 size={18} color="#38bdf8" style={{ flexShrink: 0 }} />
            <span>{whatDoesThisMean.dominantSummary}</span>
          </div>
        )}

        {/* General Public Health Advisory (Standard CPCB Guidance - No personalized medical advice) */}
        <div style={{
          padding: '1rem 1.25rem',
          background: 'rgba(255, 255, 255, 0.03)',
          border: '1px solid var(--border-subtle)',
          borderRadius: '0.65rem',
          fontSize: '0.88rem',
          color: 'var(--text-secondary)',
          lineHeight: 1.6
        }}>
          <div style={{
            fontSize: '0.78rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            color: 'var(--text-muted)',
            marginBottom: '0.35rem',
            letterSpacing: '0.04em'
          }}>
            General Air Quality Advisory ({resolvedCategory})
          </div>
          <div>{whatDoesThisMean.publicGuidance}</div>
          <div style={{
            marginTop: '0.5rem',
            fontSize: '0.75rem',
            color: 'var(--text-muted)',
            fontStyle: 'italic'
          }}>
            * This advisory is general public guidance based on official AQI benchmarks and does not constitute personalized medical advice.
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 6. "HOW CONFIDENT IS THIS PREDICTION?" SECTION (Requirement 7)        */}
      {/* ==================================================================== */}
      <div className="glass-card" style={{
        background: 'rgba(15, 23, 42, 0.6)',
        border: '1px solid var(--border-subtle)',
        marginBottom: '2rem',
        padding: '1.25rem 1.5rem',
        display: 'flex',
        alignItems: 'flex-start',
        gap: '0.85rem'
      }}>
        <div style={{
          background: 'rgba(148, 163, 184, 0.12)',
          padding: '0.5rem',
          borderRadius: '0.5rem',
          color: '#94a3b8',
          flexShrink: 0,
          marginTop: '0.1rem'
        }}>
          <HelpCircle size={22} />
        </div>

        <div>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: '0 0 0.35rem', color: 'var(--text-primary)' }}>
            How confident is this prediction?
          </h3>
          <p style={{
            color: '#cbd5e1',
            fontSize: '0.92rem',
            fontWeight: 600,
            margin: '0 0 0.4rem'
          }}>
            Model explanation available. Prediction uncertainty has not been quantified.
          </p>
          <p style={{
            color: 'var(--text-muted)',
            fontSize: '0.82rem',
            lineHeight: 1.6,
            margin: 0
          }}>
            The AI model provides local interpretability through LIME to explain which features influenced this specific prediction.
            However, formal statistical prediction intervals and calibrated uncertainty percentages are not estimated for this model run.
          </p>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 7. EXPANDABLE SECTION: "VIEW TECHNICAL DETAILS" (Requirement 8)       */}
      {/* ==================================================================== */}
      <div style={{
        borderTop: '1px solid var(--border-subtle)',
        paddingTop: '1.5rem'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          flexWrap: 'wrap'
        }}>
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
              Technical Explanation & LIME Diagnostics
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: '0.2rem 0 0' }}>
              Raw feature names, mathematical rule intervals, and exact contribution weights for machine learning inspection.
            </p>
          </div>

          <button
            type="button"
            className="btn-secondary"
            onClick={() => setShowTechnicalDetails(prev => !prev)}
            style={{
              fontSize: '0.85rem',
              padding: '0.5rem 1rem',
              cursor: 'pointer'
            }}
          >
            {showTechnicalDetails ? (
              <>
                <ChevronUp size={16} />
                Hide Technical Details
              </>
            ) : (
              <>
                <ChevronDown size={16} />
                View Technical Details
              </>
            )}
          </button>
        </div>

        {/* Expandable Technical Details Body */}
        {showTechnicalDetails && (
          <div style={{
            marginTop: '1.5rem',
            padding: '1.5rem',
            background: 'rgba(15, 23, 42, 0.75)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '0.85rem',
            animation: 'fadeIn 0.25s ease-in-out'
          }}>

            {/* Technical Chart Legend (Requirement 8) */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '1rem',
              flexWrap: 'wrap',
              marginBottom: '1rem',
              paddingBottom: '0.75rem',
              borderBottom: '1px solid var(--border-subtle)'
            }}>
              <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                LIME Local Feature Contribution Weights
              </div>

              {/* Chart Legend */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', fontSize: '0.82rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <div style={{ width: '12px', height: '12px', borderRadius: '2px', background: '#ef4444' }} />
                  <span style={{ color: '#f87171' }}>Red: pushes prediction higher (+AQI)</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <div style={{ width: '12px', height: '12px', borderRadius: '2px', background: '#10b981' }} />
                  <span style={{ color: '#34d399' }}>Green: pushes prediction lower (-AQI)</span>
                </div>
              </div>
            </div>

            {/* Technical Bar Chart */}
            {chartData.length > 0 ? (
              <div style={{ width: '100%', height: '340px', margin: '0.5rem 0 1.5rem' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={chartData}
                    margin={{ top: 10, right: 30, left: 160, bottom: 10 }}
                  >
                    <XAxis
                      type="number"
                      stroke="var(--text-muted)"
                      fontSize={11}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      stroke="var(--text-secondary)"
                      fontSize={11}
                      tickLine={false}
                      width={150}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <ReferenceLine x={0} stroke="rgba(255, 255, 255, 0.25)" strokeWidth={1.5} />
                    <Bar dataKey="value" radius={[4, 4, 4, 4]}>
                      {chartData.map((entry, index) => (
                        <Cell
                          key={`lime-cell-${index}`}
                          fill={entry.value > 0 ? '#ef4444' : '#10b981'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div style={{ color: 'var(--text-muted)', padding: '1rem 0' }}>
                No local feature contributions calculated.
              </div>
            )}

            {/* Preserved Raw Positive & Negative Cards with Numerical Values & Rules */}
            <div className="grid-2" style={{ gap: '1rem', marginTop: '1rem', marginBottom: '1.5rem' }}>
              {/* Raw Positive */}
              <div style={{
                background: 'rgba(239, 68, 68, 0.05)',
                border: '1px solid rgba(239, 68, 68, 0.2)',
                borderRadius: '0.5rem',
                padding: '1rem'
              }}>
                <div style={{ color: '#f87171', fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.75rem' }}>
                  Raw Positive Contributions (+AQI)
                </div>
                {topPositive && topPositive.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {topPositive.map((item, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '0.45rem 0.6rem',
                          background: 'rgba(0,0,0,0.2)',
                          borderRadius: '0.35rem',
                          fontSize: '0.8rem'
                        }}
                      >
                        <div>
                          <strong style={{ color: '#f87171' }}>{item.feature}</strong>
                          <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem', fontFamily: 'monospace' }}>
                            {item.rule}
                          </div>
                        </div>
                        <span style={{ color: '#f87171', fontWeight: 700, fontFamily: 'monospace' }}>
                          +{Number(item.value).toFixed(4)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>None</span>
                )}
              </div>

              {/* Raw Negative */}
              <div style={{
                background: 'rgba(16, 185, 129, 0.05)',
                border: '1px solid rgba(16, 185, 129, 0.2)',
                borderRadius: '0.5rem',
                padding: '1rem'
              }}>
                <div style={{ color: '#34d399', fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.75rem' }}>
                  Raw Negative Contributions (-AQI)
                </div>
                {topNegative && topNegative.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {topNegative.map((item, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '0.45rem 0.6rem',
                          background: 'rgba(0,0,0,0.2)',
                          borderRadius: '0.35rem',
                          fontSize: '0.8rem'
                        }}
                      >
                        <div>
                          <strong style={{ color: '#34d399' }}>{item.feature}</strong>
                          <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem', fontFamily: 'monospace' }}>
                            {item.rule}
                          </div>
                        </div>
                        <span style={{ color: '#34d399', fontWeight: 700, fontFamily: 'monospace' }}>
                          {Number(item.value).toFixed(4)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>None</span>
                )}
              </div>
            </div>

            {/* Preserved Full LIME Rules Table */}
            {limeValues && limeValues.length > 0 && (
              <div>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  color: 'var(--text-secondary)',
                  fontSize: '0.85rem',
                  marginBottom: '0.75rem'
                }}>
                  <Layers size={16} />
                  <strong>Complete LIME Local Rules Table</strong>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)', textAlign: 'left' }}>
                        <th style={{ padding: '0.5rem 0.75rem' }}>Feature</th>
                        <th style={{ padding: '0.5rem 0.75rem' }}>Mathematical Rule / Range</th>
                        <th style={{ padding: '0.5rem 0.75rem', textAlign: 'right' }}>LIME Weight</th>
                      </tr>
                    </thead>
                    <tbody>
                      {limeValues.map((row, i) => (
                        <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                          <td style={{ padding: '0.55rem 0.75rem', fontWeight: 600 }}>{row.feature}</td>
                          <td style={{ padding: '0.55rem 0.75rem', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>
                            {row.rule}
                          </td>
                          <td style={{
                            padding: '0.55rem 0.75rem',
                            textAlign: 'right',
                            fontWeight: 700,
                            fontFamily: 'monospace',
                            color: Number(row.value) > 0 ? '#f87171' : '#34d399'
                          }}>
                            {Number(row.value) > 0 ? `+${Number(row.value).toFixed(4)}` : Number(row.value).toFixed(4)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

          </div>
        )}
      </div>

    </div>
  );
}
