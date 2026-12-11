import React, { useEffect, useState, useMemo } from 'react';
import { RefreshCw, BrainCircuit, Sparkles } from 'lucide-react';

import LocationBar from '../components/LocationBar';
import { useLocation } from '../context/LocationContext';
import { synthesizeDualExplanation } from '../utils/featureDictionary';
import { getAQICategoryDetails } from '../utils/aqiStandards';
import { submitPrediction } from '../services/api';

export default function ExplainabilityPage() {
    const { selectedCity, coordinates } = useLocation();

    const [explanation, setExplanation] = useState(null);
    const [prediction, setPrediction] = useState(null);
    const [currentAQI, setCurrentAQI] = useState(null);
    const [pollutants, setPollutants] = useState(null);
    const [resolvedLocation, setResolvedLocation] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const loadExplanation = async () => {
        setLoading(true);
        setError('');

        try {
            const response = await submitPrediction({
                city: selectedCity,
                lat: coordinates?.lat,
                lng: coordinates?.lng
            });

            setPrediction(response?.prediction || null);
            setExplanation(response?.explanation || null);
            setCurrentAQI(response?.currentAQI || null);
            setPollutants(response?.pollutants || null);
            setResolvedLocation(response?.location || null);
        } catch (err) {
            setError(
                err?.response?.data?.error ||
                err?.message ||
                'Unable to generate AI explanation.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadExplanation();
    }, [selectedCity, coordinates?.lat, coordinates?.lng]);

    const displayCity = resolvedLocation?.city || selectedCity;

    // Synthesize both SHAP and LIME dynamically
    const dualExplanation = useMemo(() => {
        if (!explanation) return null;
        return synthesizeDualExplanation({
            prediction,
            explanation,
            currentAQI,
            pollutants,
            cityName: displayCity,
            forecastHorizon: prediction?.forecastHorizon || '24-hour'
        });
    }, [prediction, explanation, currentAQI, pollutants, displayCity]);

    return (
        <div className="page-wrapper">
            <div className="container" style={{ maxWidth: '820px' }}>

                {/* Header */}
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '1rem',
                    flexWrap: 'wrap',
                    marginBottom: '2rem'
                }}>
                    <div>
                        <div className="badge badge-satisfactory" style={{ marginBottom: '0.4rem' }}>
                            <Sparkles size={14} />
                            Explainable AI
                        </div>
                        <h1 style={{ fontSize: '2.1rem', margin: 0 }}>
                            Prediction Explanation
                        </h1>
                    </div>

                    <button
                        className="btn-secondary"
                        onClick={loadExplanation}
                        disabled={loading}
                        style={{ fontSize: '0.85rem' }}
                    >
                        <RefreshCw
                            size={15}
                            className={loading ? 'animate-spin' : ''}
                        />
                        {loading ? 'Analyzing...' : 'Recalculate'}
                    </button>
                </div>

                <LocationBar />

                {error && (
                    <div className="glass-card" style={{ color: '#fca5a5', marginBottom: '1.5rem' }}>
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="glass-card" style={{ padding: '3.5rem', textAlign: 'center' }}>
                        <BrainCircuit size={38} style={{ margin: '0 auto 1rem', color: '#38bdf8' }} />
                        <h3>Analyzing prediction with SHAP &amp; LIME...</h3>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.3rem' }}>
                            Evaluating multi-model feature attributions for {selectedCity || 'your location'}.
                        </p>
                    </div>
                ) : dualExplanation ? (
                    <>
                    <div className="glass-card-elevated" style={{ padding: 'clamp(1.25rem, 4vw, 2.5rem)' }}>

                        {/* Live vs Predicted Summary Strip */}
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                            gap: '1rem',
                            paddingBottom: '1.5rem',
                            marginBottom: '1.75rem',
                            borderBottom: '1px solid var(--border-subtle)'
                        }}>
                            <div>
                                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
                                    Current Live AQI (CPCB)
                                </div>
                                <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.45rem', marginTop: '0.25rem' }}>
                                    <span style={{ fontSize: '1.75rem', fontWeight: 800, color: getAQICategoryDetails(currentAQI?.value).color }}>
                                        {currentAQI?.value !== undefined && currentAQI?.value !== null ? Math.round(currentAQI.value) : '--'}
                                    </span>
                                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                                        {currentAQI?.category || ''}
                                    </span>
                                </div>
                            </div>

                            <div>
                                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
                                    AI Predicted AQI (24h)
                                </div>
                                <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.45rem', marginTop: '0.25rem' }}>
                                    <span style={{ fontSize: '1.75rem', fontWeight: 800, color: getAQICategoryDetails(dualExplanation.predictedAQI).color }}>
                                        {dualExplanation.predictedAQI}
                                    </span>
                                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                                        {dualExplanation.predictedCategory}
                                    </span>
                                </div>
                            </div>

                            <div>
                                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
                                    Location &amp; Model
                                </div>
                                <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '0.35rem' }}>
                                    {displayCity}
                                </div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                    {prediction?.modelName || 'XGBoost_AQI_Predictor'}
                                </div>
                            </div>
                        </div>

                        {/* SECTION 1: WHY THIS AQI? */}
                        <section style={{ marginBottom: '2rem' }}>
                            <h2 style={{
                                fontSize: '1.25rem',
                                fontWeight: 700,
                                color: 'var(--text-primary)',
                                marginBottom: '0.75rem',
                                letterSpacing: '0.01em'
                            }}>
                                Why This AQI?
                            </h2>
                            <p style={{
                                fontSize: '1.05rem',
                                color: 'var(--text-secondary)',
                                lineHeight: 1.7,
                                margin: 0
                            }}>
                                "{dualExplanation.whyThisAQI}"
                            </p>

                            {/* Compact Key Air Readings */}
                            {pollutants && (
                                <div style={{
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: '0.5rem',
                                    marginTop: '1rem'
                                }}>
                                    {[
                                        { key: 'pm25', label: 'PM2.5', unit: 'µg/m³' },
                                        { key: 'pm10', label: 'PM10', unit: 'µg/m³' },
                                        { key: 'o3', label: 'Ozone (O₃)', unit: 'µg/m³' },
                                        { key: 'no2', label: 'NO₂', unit: 'µg/m³' }
                                    ].filter(item => pollutants[item.key] !== null && pollutants[item.key] !== undefined).map(item => (
                                        <span key={item.key} style={{
                                            fontSize: '0.8rem',
                                            color: 'var(--text-secondary)',
                                            background: 'rgba(255, 255, 255, 0.04)',
                                            border: '1px solid var(--border-subtle)',
                                            borderRadius: '999px',
                                            padding: '0.3rem 0.75rem'
                                        }}>
                                            {item.label}: <strong style={{ color: 'var(--text-primary)' }}>{Number(pollutants[item.key]).toFixed(1)} {item.unit}</strong>
                                        </span>
                                    ))}
                                </div>
                            )}
                        </section>

                        {/* SECTION 2: MAIN FACTORS */}
                        <section style={{ marginBottom: '2.25rem' }}>
                            <h2 style={{
                                fontSize: '1.25rem',
                                fontWeight: 700,
                                color: 'var(--text-primary)',
                                marginBottom: '0.85rem',
                                letterSpacing: '0.01em'
                            }}>
                                Main Factors:
                            </h2>
                            <ul style={{
                                listStyleType: 'none',
                                padding: 0,
                                margin: 0,
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '0.75rem'
                            }}>
                                {dualExplanation.mainFactors.map((factor, index) => (
                                    <li
                                        key={index}
                                        style={{
                                            fontSize: '1rem',
                                            color: 'var(--text-secondary)',
                                            lineHeight: 1.6,
                                            display: 'flex',
                                            alignItems: 'flex-start',
                                            gap: '0.65rem'
                                        }}
                                    >
                                        <span style={{
                                            color: factor.type === 'increasing' ? '#f87171' : factor.type === 'decreasing' ? '#34d399' : '#38bdf8',
                                            fontSize: '1.25rem',
                                            lineHeight: 1,
                                            flexShrink: 0
                                        }}>
                                            •
                                        </span>
                                        <span>{factor.text}</span>
                                    </li>
                                ))}
                            </ul>
                        </section>

                        {/* SECTION 3: WHAT DOES THIS MEAN? */}
                        <section>
                            <h2 style={{
                                fontSize: '1.25rem',
                                fontWeight: 700,
                                color: 'var(--text-primary)',
                                marginBottom: '0.75rem',
                                letterSpacing: '0.01em'
                            }}>
                                What Does This Mean?
                            </h2>
                            <p style={{
                                fontSize: '1.05rem',
                                color: 'var(--text-secondary)',
                                lineHeight: 1.7,
                                margin: 0
                            }}>
                                "{dualExplanation.whatDoesThisMean}"
                            </p>

                            {dualExplanation.everydayTips?.length > 0 && (
                                <div style={{
                                    marginTop: '1rem',
                                    padding: '0.9rem 1.1rem',
                                    borderRadius: '0.75rem',
                                    background: 'rgba(56, 189, 248, 0.06)',
                                    border: '1px solid rgba(56, 189, 248, 0.18)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '0.45rem'
                                }}>
                                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                        Simple Advice for Today
                                    </div>
                                    {dualExplanation.everydayTips.map((tip, idx) => (
                                        <div key={idx} style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                                            • {tip}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>

                    </div>
                </>
                ) : null}

            </div>
        </div>
    );
}