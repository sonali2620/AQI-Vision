import React, { useEffect, useState } from 'react';
import {
    BrainCircuit,
    RefreshCw,
    TrendingUp,
    AlertTriangle,
    Bell,
    HeartPulse,
    Sparkles,
    ShieldCheck,
    ArrowRight
} from 'lucide-react';
import { Link } from 'react-router-dom';

import LocationBar from '../components/LocationBar';
import { useLocation } from '../context/LocationContext';
import { requestNotificationPermission, sendBrowserNotification } from '../utils/browserNotification';

import {
    submitPrediction,
    fetchModelInfo
} from '../services/api';
import { getFeatureInfo } from '../utils/featureDictionary';

export default function PredictionPage() {
    const { selectedCity, coordinates } = useLocation();

    const [result, setResult] = useState(null);
    const [modelInfo, setModelInfo] = useState(null);

    const [loading, setLoading] = useState(false);
    const [modelLoading, setModelLoading] = useState(true);
    const [error, setError] = useState('');

    const generatePrediction = async () => {
        setLoading(true);
        setError('');
        setResult(null);

        try {
            const response = await submitPrediction({
                city: selectedCity,
                lat: coordinates?.lat,
                lng: coordinates?.lng
            });

            setResult(response);

            // Trigger browser notification if alert was generated
            if (response?.alert) {
                const granted = await requestNotificationPermission();
                if (granted) {
                    sendBrowserNotification(`AQI Alert: ${response.alert.location}`, {
                        body: response.alert.message,
                        tag: `aqi-alert-${response.predictionId}`
                    });
                }
            }
        } catch (err) {
            setError(
                err?.response?.data?.error ||
                err?.response?.data?.message ||
                err?.message ||
                'Prediction failed.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        generatePrediction();

        fetchModelInfo()
            .then(setModelInfo)
            .catch(err => console.warn(err))
            .finally(() => setModelLoading(false));
    }, [selectedCity, coordinates?.lat, coordinates?.lng]);

    const prediction = result?.prediction;

    return (
        <div className="page-wrapper">
            <div className="container">

                <div style={{ marginBottom: '1.5rem' }}>
                    <div className="badge badge-satisfactory">
                        <BrainCircuit size={14} />
                        Machine Learning Prediction
                    </div>

                    <h1 style={{
                        fontSize: '2.3rem',
                        marginTop: '0.6rem'
                    }}>
                        AQI Prediction
                    </h1>

                    <p style={{ color: 'var(--text-secondary)' }}>
                        Generate an AQI prediction using the configured ML inference service.
                    </p>
                </div>

                <LocationBar />

                {error && (
                    <div className="glass-card" style={{
                        borderColor: 'rgba(239,68,68,0.4)',
                        color: '#fca5a5',
                        display: 'flex',
                        gap: '0.6rem',
                        marginBottom: '1.5rem'
                    }}>
                        <AlertTriangle size={20} />
                        {error}
                    </div>
                )}

                <div style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    marginBottom: '1.5rem'
                }}>
                    <button
                        className="btn-primary"
                        onClick={generatePrediction}
                        disabled={loading}
                    >
                        <RefreshCw
                            size={16}
                            className={loading ? 'animate-spin' : ''}
                        />
                        {loading ? 'Generating...' : 'Generate Prediction'}
                    </button>
                </div>

                {loading && !prediction ? (
                    <div className="glass-card" style={{
                        textAlign: 'center',
                        padding: '4rem'
                    }}>
                        <BrainCircuit
                            size={40}
                            style={{ margin: '0 auto 1rem' }}
                        />
                        <h3>Running AI prediction...</h3>
                        <p style={{
                            color: 'var(--text-muted)',
                            marginTop: '0.5rem'
                        }}>
                            The backend is sending the environmental features to the ML service.
                        </p>
                    </div>
                ) : prediction ? (
                    <>
                        {/* Alert Banner if triggered */}
                        {result?.alert && (
                            <div className="glass-card" style={{
                                borderColor: 'rgba(239, 68, 68, 0.5)',
                                background: 'rgba(239, 68, 68, 0.1)',
                                marginBottom: '1.5rem',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '1rem',
                                flexWrap: 'wrap'
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                    <div style={{
                                        background: 'rgba(239, 68, 68, 0.2)',
                                        padding: '0.5rem',
                                        borderRadius: '0.5rem',
                                        color: '#f87171'
                                    }}>
                                        <Bell size={22} />
                                    </div>
                                    <div>
                                        <div style={{ fontWeight: 700, color: '#f87171', fontSize: '1.05rem' }}>
                                            {result.alert.alertType} Triggered (AQI {result.alert.aqi})
                                        </div>
                                        <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: '0.2rem' }}>
                                            {result.alert.message}
                                        </div>
                                    </div>
                                </div>
                                <Link to="/alerts" className="btn-secondary" style={{ fontSize: '0.85rem' }}>
                                    View All Alerts
                                    <ArrowRight size={14} />
                                </Link>
                            </div>
                        )}

                        <div className="grid-4">

                            <div className="glass-card">
                                <div style={{
                                    color: 'var(--text-muted)',
                                    fontSize: '0.75rem'
                                }}>
                                    CURRENT LIVE AQI (CPCB)
                                </div>

                                <div style={{
                                    fontSize: '2.6rem',
                                    fontWeight: 800,
                                    fontFamily: 'var(--font-heading)',
                                    color: '#38bdf8',
                                    marginTop: '0.4rem'
                                }}>
                                    {result?.currentAQI?.value !== undefined && result?.currentAQI?.value !== null
                                        ? Math.round(result.currentAQI.value)
                                        : '--'}
                                </div>
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                                    {result?.currentAQI?.category || ''} • {result?.location?.city || selectedCity}
                                </div>
                            </div>

                            <div className="glass-card">
                                <div style={{
                                    color: 'var(--text-muted)',
                                    fontSize: '0.75rem'
                                }}>
                                    AI PREDICTED AQI (24H)
                                </div>

                                <div style={{
                                    fontSize: '2.6rem',
                                    fontWeight: 800,
                                    fontFamily: 'var(--font-heading)',
                                    color: '#a855f7',
                                    marginTop: '0.4rem'
                                }}>
                                    {Math.round(prediction.predictedAQI)}
                                </div>
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                                    {prediction.predictedCategory}
                                </div>
                            </div>

                            <div className="glass-card">
                                <div style={{
                                    color: 'var(--text-muted)',
                                    fontSize: '0.75rem'
                                }}>
                                    DOMINANT POLLUTANT
                                </div>

                                <div style={{
                                    fontSize: '1.5rem',
                                    fontWeight: 700,
                                    marginTop: '0.7rem',
                                    color: '#f59e0b'
                                }}>
                                    {result?.currentAQI?.dominantPollutant || result?.explanation?.dominantPollutant || 'PM2.5'}
                                </div>
                            </div>

                            <div className="glass-card">
                                <div style={{
                                    color: 'var(--text-muted)',
                                    fontSize: '0.75rem'
                                }}>
                                    FORECAST HORIZON
                                </div>

                                <div style={{
                                    fontSize: '1.5rem',
                                    fontWeight: 700,
                                    marginTop: '0.7rem'
                                }}>
                                    {prediction.forecastHorizon || '24h'}
                                </div>
                            </div>

                        </div>

                        {/* 24-Hour Forecast */}
                        <section style={{ marginTop: '2rem' }}>
                            <div className="glass-card">

                                <div style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.6rem',
                                    marginBottom: '1.2rem'
                                }}>
                                    <TrendingUp size={21} color="#38bdf8" />
                                    <h2 style={{ fontSize: '1.4rem' }}>
                                        24-Hour Prediction Trend
                                    </h2>
                                </div>

                                {prediction.forecastTrend?.length ? (
                                    <div style={{
                                        display: 'grid',
                                        gridTemplateColumns:
                                            'repeat(auto-fit, minmax(110px, 1fr))',
                                        gap: '0.8rem'
                                    }}>
                                        {prediction.forecastTrend.map((point, index) => (
                                            <div
                                                key={index}
                                                className="glass-card"
                                                style={{
                                                    padding: '1rem',
                                                    textAlign: 'center'
                                                }}
                                            >
                                                <div style={{
                                                    fontSize: '0.7rem',
                                                    color: 'var(--text-muted)'
                                                }}>
                                                    {point.hour_offset}
                                                </div>

                                                <div style={{
                                                    fontSize: '1.4rem',
                                                    fontWeight: 800,
                                                    margin: '0.3rem 0'
                                                }}>
                                                    {Math.round(point.predicted_aqi)}
                                                </div>

                                                <div style={{
                                                    fontSize: '0.7rem',
                                                    color: 'var(--text-secondary)'
                                                }}>
                                                    {point.category}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p style={{ color: 'var(--text-muted)' }}>
                                        No forecast trend returned by the ML service.
                                    </p>
                                )}
                            </div>
                        </section>

                        {/* Explainable AI Highlight: SHAP + LIME */}
                        {result?.explanation && (
                            <section style={{ marginTop: '2rem' }}>
                                <div className="glass-card-elevated">
                                    <div style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        gap: '1rem',
                                        flexWrap: 'wrap',
                                        marginBottom: '1.25rem'
                                    }}>
                                        <div>
                                            <div className="badge badge-moderate">
                                                <Sparkles size={14} />
                                                Explainable AI Insights
                                            </div>
                                            <h2 style={{ fontSize: '1.5rem', marginTop: '0.5rem' }}>
                                                Why did the model predict this AQI?
                                            </h2>
                                        </div>
                                        <Link to="/explain" className="btn-primary" style={{ fontSize: '0.9rem' }}>
                                            Full SHAP & LIME Analysis
                                            <ArrowRight size={16} />
                                        </Link>
                                    </div>

                                    <div className="grid-2">
                                        {/* SHAP Summary */}
                                        <div className="glass-card">
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                                                <BrainCircuit size={18} color="#38bdf8" />
                                                <h3 style={{ fontSize: '1.1rem', margin: 0 }}>SHAP Global Attribution</h3>
                                            </div>
                                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6 }}>
                                                {result.explanation.summaryText || 'SHAP decomposed the prediction into exact feature attributions.'}
                                            </p>
                                            <div style={{ marginTop: '0.75rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                                Dominant Pollutant: <strong style={{ color: 'var(--text-primary)' }}>{result.explanation.dominantPollutant || 'PM2.5'}</strong>
                                            </div>
                                        </div>

                                        {/* LIME Summary */}
                                        <div className="glass-card">
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                                                <Sparkles size={18} color="#a855f7" />
                                                <h3 style={{ fontSize: '1.1rem', margin: 0 }}>LIME Local Explanation</h3>
                                            </div>
                                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6 }}>
                                                {result.explanation.limeSummaryText || 'LIME explains this individual AQI prediction by showing how local feature values influenced the model.'}
                                            </p>
                                            <div style={{ marginTop: '0.75rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                                Dominant Local Feature: <strong style={{ color: 'var(--text-primary)' }}>{result.explanation.limeDominantFeature ? getFeatureInfo(result.explanation.limeDominantFeature).label : 'PM2.5'}</strong>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </section>
                        )}

                        {/* Health Recommendations */}
                        {result?.health && (
                            <section style={{ marginTop: '2rem' }}>
                                <div className="glass-card">
                                    <div style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        gap: '1rem',
                                        flexWrap: 'wrap',
                                        marginBottom: '1rem'
                                    }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                                            <HeartPulse size={22} color="#f87171" />
                                            <h2 style={{ fontSize: '1.4rem' }}>
                                                Health Guidance & Advisories
                                            </h2>
                                        </div>
                                        <Link to="/health" className="btn-secondary" style={{ fontSize: '0.85rem' }}>
                                            Detailed Health Page
                                            <ArrowRight size={14} />
                                        </Link>
                                    </div>

                                    <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: '1rem' }}>
                                        {result.health.demographics?.general || 'Follow preventative precautions for the current air-quality level.'}
                                    </p>

                                    {result.health.precautions && result.health.precautions.length > 0 && (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                            {result.health.precautions.slice(0, 3).map((item, idx) => (
                                                <div key={idx} style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '0.6rem',
                                                    padding: '0.6rem 0.8rem',
                                                    background: 'rgba(255, 255, 255, 0.03)',
                                                    borderRadius: '0.5rem',
                                                    fontSize: '0.875rem',
                                                    color: 'var(--text-secondary)'
                                                }}>
                                                    <ShieldCheck size={16} color="#34d399" />
                                                    <span>{item}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </section>
                        )}

                        <section style={{ marginTop: '2rem' }}>
                            <div className="glass-card">

                                <h2 style={{
                                    fontSize: '1.4rem',
                                    marginBottom: '1rem'
                                }}>
                                    Model Information
                                </h2>

                                <div className="grid-3">

                                    <div>
                                        <div style={{
                                            color: 'var(--text-muted)',
                                            fontSize: '0.75rem'
                                        }}>
                                            MODEL
                                        </div>
                                        <strong>
                                            {prediction.modelName}
                                        </strong>
                                    </div>

                                    <div>
                                        <div style={{
                                            color: 'var(--text-muted)',
                                            fontSize: '0.75rem'
                                        }}>
                                            VERSION
                                        </div>
                                        <strong>
                                            {prediction.modelVersion}
                                        </strong>
                                    </div>

                                    <div>
                                        <div style={{
                                            color: 'var(--text-muted)',
                                            fontSize: '0.75rem'
                                        }}>
                                            ACTIVE MODEL
                                        </div>
                                        <strong>
                                            {modelLoading
                                                ? 'Loading...'
                                                : modelInfo?.active_model || 'Unavailable'}
                                        </strong>
                                    </div>

                                </div>

                            </div>
                        </section>
                    </>
                ) : null}

            </div>
        </div>
    );
}