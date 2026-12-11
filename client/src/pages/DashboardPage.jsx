import React, { useEffect, useState } from 'react';
import {
    Activity,
    BrainCircuit,
    HeartPulse,
    RefreshCw,
    ArrowRight,
    AlertTriangle,
    TrendingUp
} from 'lucide-react';
import { Link } from 'react-router-dom';

import LocationBar from '../components/LocationBar';
import AQIGauge from '../components/AQIGauge';
import PollutantCard from '../components/PollutantCard';
import WeatherCard from '../components/WeatherCard';
import SHAPWaterfallChart from '../components/SHAPWaterfallChart';

import { useLocation } from '../context/LocationContext';

import {
    fetchLiveAQI,
    fetchLiveWeather,
    submitPrediction
} from '../services/api';

export default function DashboardPage() {
    const { selectedCity, coordinates } = useLocation();

    const [aqiData, setAqiData] = useState(null);
    const [weather, setWeather] = useState(null);
    const [prediction, setPrediction] = useState(null);

    const [loading, setLoading] = useState(true);
    const [predictionLoading, setPredictionLoading] = useState(false);
    const [error, setError] = useState('');

    const loadDashboard = async () => {
        setLoading(true);
        setError('');
        // Clear old location data immediately to prevent showing stale results
        setAqiData(null);
        setWeather(null);
        setPrediction(null);

        try {
            const params = {
                city: selectedCity
            };

            if (coordinates?.lat !== undefined && coordinates?.lng !== undefined) {
                params.lat = coordinates.lat;
                params.lng = coordinates.lng;
            }

            const [aqiResponse, weatherResponse] = await Promise.all([
                fetchLiveAQI(params),
                fetchLiveWeather(params)
            ]);

            setAqiData(aqiResponse?.data || null);
            setWeather(weatherResponse?.data || null);

            try {
                setPredictionLoading(true);

                const predictionResponse = await submitPrediction({
                    city: selectedCity,
                    lat: coordinates?.lat,
                    lng: coordinates?.lng
                });

                setPrediction(predictionResponse || null);
            } catch (predictionError) {
                console.warn('Prediction unavailable:', predictionError);
                setPrediction(null);
            } finally {
                setPredictionLoading(false);
            }
        } catch (err) {
            console.error(err);

            setError(
                err?.response?.data?.error ||
                err?.message ||
                'Unable to load live environmental data.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDashboard();
    }, [selectedCity, coordinates?.lat, coordinates?.lng]);

    const pollutants = aqiData?.pollutants || {};
    const subIndices = aqiData?.subIndices || {};

    const explanation = prediction?.explanation;

    return (
        <div className="page-wrapper">
            <div className="container">

                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '1rem',
                    marginBottom: '1.5rem',
                    flexWrap: 'wrap'
                }}>
                    <div>
                        <div className="badge badge-satisfactory" style={{ marginBottom: '0.6rem' }}>
                            <Activity size={14} />
                            Environmental Dashboard
                        </div>

                        <h1 style={{ fontSize: '2.3rem', marginBottom: '0.4rem' }}>
                            Air Quality Overview
                        </h1>

                        <p style={{ color: 'var(--text-secondary)' }}>
                            Real-time air quality, weather conditions and AI-powered prediction.
                        </p>
                    </div>

                    <button
                        className="btn-secondary"
                        onClick={loadDashboard}
                        disabled={loading}
                    >
                        <RefreshCw
                            size={16}
                            className={loading ? 'animate-spin' : ''}
                        />
                        Refresh
                    </button>
                </div>

                <LocationBar />

                {error && (
                    <div className="glass-card" style={{
                        marginBottom: '1.5rem',
                        borderColor: 'rgba(239,68,68,0.35)',
                        color: '#fca5a5',
                        display: 'flex',
                        gap: '0.7rem',
                        alignItems: 'center'
                    }}>
                        <AlertTriangle size={20} />
                        <span>{error}</span>
                    </div>
                )}

                {loading ? (
                    <div className="glass-card" style={{
                        textAlign: 'center',
                        padding: '4rem'
                    }}>
                        <RefreshCw
                            size={32}
                            className="animate-spin"
                            style={{ margin: '0 auto 1rem' }}
                        />
                        <h3>Loading environmental data...</h3>
                        <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                            Fetching live AQI and weather information.
                        </p>
                    </div>
                ) : (
                    <>
                        {/* Core Status Banner distinguishing Current AQI vs AI Predicted AQI */}
                        <div className="glass-card" style={{ marginBottom: '1.5rem', padding: '1.25rem 1.5rem' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1.25rem' }}>
                                <div>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
                                        Current AQI (Calculated)
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginTop: '0.35rem' }}>
                                        <span style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'var(--font-heading)', color: '#38bdf8' }}>
                                            {aqiData?.aqi !== null && aqiData?.aqi !== undefined ? Math.round(aqiData.aqi) : 'N/A'}
                                        </span>
                                        <span style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                                            {aqiData?.category || 'Unavailable'}
                                        </span>
                                    </div>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                                        City: <strong style={{ color: 'var(--text-primary)' }}>{aqiData?.location?.city || selectedCity}</strong>
                                    </div>
                                </div>

                                <div>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
                                        Dominant Pollutant
                                    </div>
                                    <div style={{ fontSize: '1.4rem', fontWeight: 700, marginTop: '0.35rem', color: '#f59e0b' }}>
                                        {aqiData?.dominantPollutant || 'N/A'}
                                    </div>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                                        Primary pollution driver
                                    </div>
                                </div>

                                <div>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
                                        AI Predicted AQI (24h)
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginTop: '0.35rem' }}>
                                        <span style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'var(--font-heading)', color: '#a855f7' }}>
                                            {prediction?.prediction?.predictedAQI !== undefined
                                                ? Math.round(prediction.prediction.predictedAQI)
                                                : (prediction?.prediction?.value !== undefined ? Math.round(prediction.prediction.value) : '...')}
                                        </span>
                                        <span style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                                            {prediction?.prediction?.predictedCategory || prediction?.prediction?.category || ''}
                                        </span>
                                    </div>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                                        Model: {prediction?.prediction?.modelName || prediction?.prediction?.model || 'XGBoost'}
                                    </div>
                                </div>

                                <div>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
                                        Local Atmospheric Weather
                                    </div>
                                    <div style={{ fontSize: '1.2rem', fontWeight: 700, marginTop: '0.35rem', color: '#34d399' }}>
                                        {weather?.temperature !== null && weather?.temperature !== undefined ? `${weather.temperature.toFixed(1)}°C` : 'N/A'}, {weather?.humidity !== null && weather?.humidity !== undefined ? `${weather.humidity}% hum` : ''}
                                    </div>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                                        {weather?.windSpeed !== null && weather?.windSpeed !== undefined ? `${weather.windSpeed} km/h wind` : ''} • {weather?.pressure !== null && weather?.pressure !== undefined ? `${weather.pressure} hPa` : ''}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* AQI + Weather */}
                        <div className="grid-2" style={{ marginBottom: '1.5rem' }}>

                            <AQIGauge
                                aqi={aqiData?.aqi || 0}
                                category={aqiData?.category}
                                dominantPollutant={aqiData?.dominantPollutant}
                                timestamp={aqiData?.timestamp}
                            />

                            <WeatherCard weather={weather} />

                        </div>

                        {/* Pollutants */}
                        <section style={{ marginBottom: '2rem' }}>
                            <div style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: '0.75rem',
                                marginBottom: '1rem'
                            }}>
                                <div>
                                    <h2 style={{ fontSize: '1.5rem' }}>
                                        Pollutant Concentrations
                                    </h2>

                                    <p style={{
                                        color: 'var(--text-muted)',
                                        fontSize: '0.85rem'
                                    }}>
                                        Current atmospheric pollutant measurements ({aqiData?.location?.city || selectedCity})
                                    </p>
                                </div>

                                <Link to="/pollutants" className="btn-outline">
                                    View All
                                    <ArrowRight size={15} />
                                </Link>
                            </div>

                            <div className="grid-3">
                                {['pm25', 'pm10', 'no2', 'so2', 'co', 'o3', 'nh3'].map(
                                    (key) => (
                                        <PollutantCard
                                            key={key}
                                            pollutantKey={key}
                                            value={pollutants[key]}
                                            subIndex={subIndices[key]}
                                        />
                                    )
                                )}
                            </div>
                        </section>

                        {/* Prediction */}
                        <section style={{ marginBottom: '2rem' }}>
                            <div className="glass-card-elevated">

                                <div style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: '1rem',
                                    flexWrap: 'wrap',
                                    marginBottom: '1.5rem'
                                }}>
                                    <div>
                                        <div className="badge badge-satisfactory">
                                            <BrainCircuit size={14} />
                                            Explainable AI
                                        </div>

                                        <h2 style={{
                                            fontSize: '1.6rem',
                                            marginTop: '0.7rem'
                                        }}>
                                            AI AQI Prediction
                                        </h2>
                                    </div>

                                    <Link
                                        to="/prediction"
                                        className="btn-primary"
                                    >
                                        Open Prediction
                                        <ArrowRight size={16} />
                                    </Link>
                                </div>

                                {predictionLoading ? (
                                    <div style={{
                                        textAlign: 'center',
                                        padding: '2rem',
                                        color: 'var(--text-muted)'
                                    }}>
                                        <RefreshCw
                                            size={25}
                                            className="animate-spin"
                                            style={{ margin: '0 auto 0.75rem' }}
                                        />
                                        Generating prediction...
                                    </div>
                                ) : prediction?.prediction ? (
                                    <>
                                        <div className="grid-3">

                                            <div className="glass-card">
                                                <div style={{
                                                    color: 'var(--text-muted)',
                                                    fontSize: '0.75rem',
                                                    textTransform: 'uppercase'
                                                }}>
                                                    Predicted AQI
                                                </div>

                                                <div style={{
                                                    fontSize: '2.5rem',
                                                    fontWeight: 800,
                                                    fontFamily: 'var(--font-heading)',
                                                    marginTop: '0.3rem'
                                                }}>
                                                    {Math.round(
                                                        prediction.prediction.predictedAQI
                                                    )}
                                                </div>
                                            </div>

                                            <div className="glass-card">
                                                <div style={{
                                                    color: 'var(--text-muted)',
                                                    fontSize: '0.75rem',
                                                    textTransform: 'uppercase'
                                                }}>
                                                    Category
                                                </div>

                                                <div style={{
                                                    fontSize: '1.4rem',
                                                    fontWeight: 700,
                                                    marginTop: '0.5rem'
                                                }}>
                                                    {prediction.prediction.predictedCategory}
                                                </div>
                                            </div>

                                            <div className="glass-card">
                                                <div style={{
                                                    color: 'var(--text-muted)',
                                                    fontSize: '0.75rem',
                                                    textTransform: 'uppercase'
                                                }}>
                                                    Model
                                                </div>

                                                <div style={{
                                                    fontSize: '1rem',
                                                    fontWeight: 700,
                                                    marginTop: '0.5rem'
                                                }}>
                                                    {prediction.prediction.modelName}
                                                </div>

                                                <div style={{
                                                    fontSize: '0.75rem',
                                                    color: 'var(--text-muted)'
                                                }}>
                                                    {prediction.prediction.modelVersion}
                                                </div>
                                            </div>

                                        </div>

                                        {prediction.prediction.forecastTrend?.length > 0 && (
                                            <div style={{
                                                marginTop: '1.5rem'
                                            }}>
                                                <h3 style={{ fontSize: '1rem' }}>
                                                    24-Hour Forecast
                                                </h3>

                                                <div style={{
                                                    display: 'flex',
                                                    gap: '0.7rem',
                                                    overflowX: 'auto',
                                                    padding: '1rem 0'
                                                }}>
                                                    {prediction.prediction.forecastTrend
                                                        .slice(0, 12)
                                                        .map((point, index) => (
                                                            <div
                                                                key={index}
                                                                className="glass-card"
                                                                style={{
                                                                    minWidth: '100px',
                                                                    padding: '0.9rem',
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
                                                                    fontSize: '1.25rem',
                                                                    fontWeight: 800,
                                                                    margin: '0.25rem 0'
                                                                }}>
                                                                    {Math.round(point.predicted_aqi)}
                                                                </div>

                                                                <div style={{
                                                                    fontSize: '0.65rem',
                                                                    color: 'var(--text-secondary)'
                                                                }}>
                                                                    {point.category}
                                                                </div>
                                                            </div>
                                                        ))}
                                                </div>
                                            </div>
                                        )}
                                    </>
                                ) : (
                                    <div style={{
                                        color: 'var(--text-muted)',
                                        padding: '1rem 0'
                                    }}>
                                        Prediction is currently unavailable. Make sure the ML
                                        service is running.
                                    </div>
                                )}
                            </div>
                        </section>

                        {/* SHAP */}
                        {explanation && (
                            <section style={{ marginBottom: '2rem' }}>
                                <div className="glass-card">

                                    <div style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        gap: '1rem',
                                        flexWrap: 'wrap'
                                    }}>
                                        <div>
                                            <div className="badge badge-moderate">
                                                <BrainCircuit size={14} />
                                                SHAP Explanation
                                            </div>

                                            <h2 style={{
                                                fontSize: '1.5rem',
                                                marginTop: '0.7rem'
                                            }}>
                                                What influenced the prediction?
                                            </h2>
                                        </div>

                                        <Link
                                            to="/explain"
                                            className="btn-outline"
                                        >
                                            Detailed Explanation
                                            <ArrowRight size={15} />
                                        </Link>
                                    </div>

                                    <p style={{
                                        color: 'var(--text-secondary)',
                                        marginTop: '1rem',
                                        lineHeight: 1.7
                                    }}>
                                        {explanation.summaryText}
                                    </p>

                                    <SHAPWaterfallChart
                                        baseValue={explanation.baseValue}
                                        predictedValue={explanation.predictedValue}
                                        topPositive={
                                            explanation.topPositiveContributors || []
                                        }
                                        topNegative={
                                            explanation.topNegativeContributors || []
                                        }
                                    />
                                </div>
                            </section>
                        )}

                        {/* Health */}
                        {prediction?.health && (
                            <section>
                                <div className="glass-card">

                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.75rem',
                                        marginBottom: '0.75rem'
                                    }}>
                                        <HeartPulse
                                            size={22}
                                            color="#f87171"
                                        />

                                        <h2 style={{ fontSize: '1.4rem' }}>
                                            Health Awareness
                                        </h2>
                                    </div>

                                    <p style={{
                                        color: 'var(--text-secondary)',
                                        lineHeight: 1.7
                                    }}>
                                        {prediction.health?.precautions?.[0] ||
                                            prediction.health?.pollutantSpecificAdvice ||
                                            'Follow the recommended precautions for the current air-quality level.'}
                                    </p>

                                    <Link
                                        to="/health"
                                        className="btn-outline"
                                        style={{ marginTop: '1rem' }}
                                    >
                                        View Health Guidance
                                        <ArrowRight size={15} />
                                    </Link>

                                </div>
                            </section>
                        )}

                    </>
                )}
            </div>
        </div>
    );
}

