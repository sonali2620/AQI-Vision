import React, { useEffect, useState } from 'react';
import {
    HeartPulse,
    RefreshCw,
    ShieldCheck,
    Users,
    AlertTriangle
} from 'lucide-react';

import { useLocation } from '../context/LocationContext';

import {
    fetchLiveAQI,
    fetchHealthGuidance
} from '../services/api';

export default function HealthPage() {
    const { selectedCity, coordinates } = useLocation();

    const [aqi, setAqi] = useState(null);
    const [guidance, setGuidance] = useState(null);

    const [loading, setLoading] = useState(true);

    const loadHealth = async () => {
        setLoading(true);

        try {
            const params = coordinates
                ? {
                    lat: coordinates.lat,
                    lng: coordinates.lng
                }
                : { city: selectedCity };

            const aqiResponse = await fetchLiveAQI(params);
            const currentAQI = aqiResponse?.data?.aqi || 0;
            const pollutant =
                aqiResponse?.data?.dominantPollutant || 'PM2.5';

            setAqi(aqiResponse?.data);

            const guidanceResponse =
                await fetchHealthGuidance({
                    aqi: currentAQI,
                    pollutant
                });

            setGuidance(guidanceResponse);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadHealth();
    }, [selectedCity, coordinates?.lat, coordinates?.lng]);

    const demographics = guidance?.demographics || {};

    return (
        <div className="page-wrapper">
            <div className="container">

                <div style={{ marginBottom: '2rem' }}>
                    <div className="badge badge-very-poor">
                        <HeartPulse size={14} />
                        Health Awareness
                    </div>

                    <h1 style={{
                        fontSize: '2.3rem',
                        marginTop: '0.6rem'
                    }}>
                        Air Quality Health Guidance
                    </h1>

                    <p style={{
                        color: 'var(--text-secondary)',
                        maxWidth: '850px'
                    }}>
                        Educational health guidance based on the current AQI and
                        dominant pollutant.
                    </p>
                </div>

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
                        Preparing health guidance...
                    </div>
                ) : guidance ? (
                    <>
                        <div className="grid-3">

                            <div className="glass-card">
                                <div style={{
                                    color: 'var(--text-muted)',
                                    fontSize: '0.75rem'
                                }}>
                                    CURRENT AQI
                                </div>

                                <div style={{
                                    fontSize: '2.5rem',
                                    fontWeight: 800
                                }}>
                                    {Math.round(guidance.aqi ?? aqi?.aqi ?? 0)}
                                </div>
                            </div>

                            <div className="glass-card">
                                <div style={{
                                    color: 'var(--text-muted)',
                                    fontSize: '0.75rem'
                                }}>
                                    CATEGORY
                                </div>

                                <div style={{
                                    fontSize: '1.4rem',
                                    fontWeight: 700
                                }}>
                                    {guidance.category}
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
                                    fontSize: '1.4rem',
                                    fontWeight: 700
                                }}>
                                    {guidance.dominantPollutant}
                                </div>
                            </div>

                        </div>

                        <section style={{ marginTop: '2rem' }}>
                            <div className="glass-card">

                                <div style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.6rem',
                                    marginBottom: '1rem'
                                }}>
                                    <ShieldCheck size={21} color="#34d399" />

                                    <h2 style={{ fontSize: '1.4rem' }}>
                                        Recommended Precautions
                                    </h2>
                                </div>

                                <div style={{
                                    display: 'grid',
                                    gap: '0.7rem'
                                }}>
                                    {(guidance.precautions || []).map(
                                        (item, index) => (
                                            <div
                                                key={index}
                                                style={{
                                                    padding: '0.8rem 1rem',
                                                    background:
                                                        'rgba(255,255,255,0.03)',
                                                    borderRadius: '0.6rem',
                                                    color: 'var(--text-secondary)'
                                                }}
                                            >
                                                {item}
                                            </div>
                                        )
                                    )}
                                </div>

                            </div>
                        </section>

                        <section style={{ marginTop: '2rem' }}>
                            <h2 style={{
                                fontSize: '1.4rem',
                                marginBottom: '1rem'
                            }}>
                                Demographic Guidance
                            </h2>

                            <div className="grid-2">

                                {[
                                    ['General', demographics.general],
                                    ['Children', demographics.children],
                                    ['Elderly', demographics.elderly],
                                    ['Sensitive Groups', demographics.sensitive]
                                ].map(([title, text]) => (
                                    <div
                                        className="glass-card"
                                        key={title}
                                    >
                                        <div style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.5rem',
                                            marginBottom: '0.7rem'
                                        }}>
                                            <Users size={18} color="#38bdf8" />
                                            <h3 style={{ fontSize: '1.05rem' }}>
                                                {title}
                                            </h3>
                                        </div>

                                        <p style={{
                                            color: 'var(--text-secondary)',
                                            lineHeight: 1.7
                                        }}>
                                            {text || 'No additional guidance available.'}
                                        </p>
                                    </div>
                                ))}

                            </div>
                        </section>

                        {guidance.pollutantSpecificAdvice && (
                            <section style={{ marginTop: '2rem' }}>
                                <div className="glass-card">

                                    <h2 style={{
                                        fontSize: '1.4rem',
                                        marginBottom: '0.7rem'
                                    }}>
                                        Pollutant-Specific Advice
                                    </h2>

                                    <p style={{
                                        color: 'var(--text-secondary)',
                                        lineHeight: 1.7
                                    }}>
                                        {guidance.pollutantSpecificAdvice}
                                    </p>

                                </div>
                            </section>
                        )}

                        {guidance.disclaimer && (
                            <div style={{
                                marginTop: '2rem',
                                display: 'flex',
                                gap: '0.6rem',
                                padding: '1rem',
                                borderRadius: '0.75rem',
                                background: 'rgba(245,158,11,0.08)',
                                border:
                                    '1px solid rgba(245,158,11,0.2)',
                                color: 'var(--text-muted)',
                                fontSize: '0.8rem'
                            }}>
                                <AlertTriangle size={18} />
                                <span>{guidance.disclaimer}</span>
                            </div>
                        )}

                        <div style={{
                            display: 'flex',
                            justifyContent: 'flex-end',
                            marginTop: '1.5rem'
                        }}>
                            <button
                                className="btn-secondary"
                                onClick={loadHealth}
                            >
                                <RefreshCw size={16} />
                                Refresh Guidance
                            </button>
                        </div>
                    </>
                ) : (
                    <div className="glass-card">
                        Health guidance is currently unavailable.
                    </div>
                )}

            </div>
        </div>
    );
}