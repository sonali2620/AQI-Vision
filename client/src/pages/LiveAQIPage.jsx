import React, { useEffect, useState } from 'react';
import {
    RefreshCw,
    Wind,
    MapPin,
    Thermometer,
    Droplets,
    CloudSun,
    AlertCircle
} from 'lucide-react';

import LocationBar from '../components/LocationBar';
import AQIGauge from '../components/AQIGauge';
import PollutantCard from '../components/PollutantCard';

import { useLocation } from '../context/LocationContext';
import { fetchLiveAQI, fetchLiveWeather } from '../services/api';

export default function LiveAQIPage() {
    const { selectedCity, coordinates } = useLocation();

    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [weather, setWeather] = useState(null);
    const [weatherLoading, setWeatherLoading] = useState(true);
    const [weatherError, setWeatherError] = useState('');

    const loadData = async () => {
        setLoading(true);
        setWeatherLoading(true);
        setError('');
        setWeatherError('');

        try {
            const params = {
                city: selectedCity
            };

            if (coordinates?.lat !== undefined && coordinates?.lng !== undefined) {
                params.lat = coordinates.lat;
                params.lng = coordinates.lng;
            }

            const [aqiResult, weatherResult] = await Promise.allSettled([
                fetchLiveAQI(params),
                fetchLiveWeather(params)
            ]);

            if (aqiResult.status === 'fulfilled') {
                setData(aqiResult.value?.data || null);
            } else {
                setError(
                    aqiResult.reason?.response?.data?.error ||
                    aqiResult.reason?.message ||
                    'Unable to fetch live AQI.'
                );
                setData(null);
            }

            if (weatherResult.status === 'fulfilled') {
                setWeather(weatherResult.value?.data || null);
            } else {
                setWeatherError(
                    weatherResult.reason?.response?.data?.error ||
                    weatherResult.reason?.message ||
                    'Live weather data unavailable for this location.'
                );
                setWeather(null);
            }
        } finally {
            setLoading(false);
            setWeatherLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, [selectedCity, coordinates?.lat, coordinates?.lng]);

    const pollutants = data?.pollutants || {};
    const subIndices = data?.subIndices || {};

    return (
        <div className="page-wrapper">
            <div className="container">

                <div style={{ marginBottom: '1.5rem' }}>
                    <div className="badge badge-satisfactory">
                        <Wind size={14} />
                        Live Monitoring
                    </div>

                    <h1 style={{
                        fontSize: '2.3rem',
                        marginTop: '0.6rem'
                    }}>
                        Real-Time Air Quality
                    </h1>

                    <p style={{ color: 'var(--text-secondary)' }}>
                        Current atmospheric and meteorological conditions for the selected location.
                    </p>
                </div>

                <LocationBar />

                {error && (
                    <div className="glass-card" style={{
                        color: '#fca5a5',
                        marginBottom: '1.5rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.6rem'
                    }}>
                        <AlertCircle size={18} />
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
                        Fetching live monitoring data...
                    </div>
                ) : data ? (
                    <>
                        <div className="grid-2">
                            <AQIGauge
                                aqi={data.aqi}
                                category={data.category}
                                dominantPollutant={data.dominantPollutant}
                                timestamp={data.timestamp}
                            />

                            <div className="glass-card" style={{
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between'
                            }}>
                                <div>
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.6rem',
                                        marginBottom: '1rem'
                                    }}>
                                        <MapPin size={19} color="#38bdf8" />
                                        <h2 style={{ fontSize: '1.3rem' }}>
                                            Monitoring Location
                                        </h2>
                                    </div>

                                    <div style={{
                                        fontSize: '1.5rem',
                                        fontWeight: 800,
                                        fontFamily: 'var(--font-heading)'
                                    }}>
                                        {data.location?.city || selectedCity}
                                    </div>

                                    <p style={{
                                        color: 'var(--text-muted)',
                                        marginTop: '0.4rem'
                                    }}>
                                        {data.location?.state || ''}
                                        {data.location?.country
                                            ? `, ${data.location.country}`
                                            : ''}
                                    </p>
                                </div>

                                <div style={{
                                    marginTop: '1.5rem',
                                    paddingTop: '1rem',
                                    borderTop: '1px solid var(--border-subtle)',
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: '1.25rem',
                                    fontSize: '0.85rem',
                                    color: 'var(--text-secondary)'
                                }}>
                                    {(coordinates?.lat !== undefined || data.location?.latitude !== undefined) && (
                                        <div>
                                            <span style={{ color: 'var(--text-muted)' }}>Coordinates: </span>
                                            {Number(coordinates?.lat ?? data.location?.latitude).toFixed(3)}° N, {Number(coordinates?.lng ?? data.location?.longitude).toFixed(3)}° E
                                        </div>
                                    )}
                                    {data.timestamp && (
                                        <div>
                                            <span style={{ color: 'var(--text-muted)' }}>Updated: </span>
                                            {new Date(data.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Weather Conditions Section */}
                        <section style={{ marginTop: '2rem' }}>
                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                marginBottom: '1rem',
                                flexWrap: 'wrap',
                                gap: '0.5rem'
                            }}>
                                <h2 style={{
                                    fontSize: '1.5rem',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.6rem'
                                }}>
                                    <CloudSun size={24} color="#38bdf8" />
                                    Weather Conditions
                                </h2>

                                {weather?.condition && (
                                    <span style={{
                                        fontSize: '0.8rem',
                                        fontWeight: 600,
                                        padding: '0.25rem 0.75rem',
                                        borderRadius: '9999px',
                                        background: 'rgba(56, 189, 248, 0.1)',
                                        color: '#38bdf8',
                                        border: '1px solid rgba(56, 189, 248, 0.25)'
                                    }}>
                                        {weather.condition}
                                    </span>
                                )}
                            </div>

                            {weatherLoading ? (
                                <div className="glass-card" style={{
                                    textAlign: 'center',
                                    padding: '2.5rem',
                                    color: 'var(--text-muted)'
                                }}>
                                    <RefreshCw
                                        size={24}
                                        className="animate-spin"
                                        style={{ margin: '0 auto 0.75rem' }}
                                    />
                                    <div>Fetching live weather data...</div>
                                </div>
                            ) : weatherError ? (
                                <div className="glass-card" style={{
                                    color: '#fca5a5',
                                    padding: '1.25rem',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.6rem'
                                }}>
                                    <AlertCircle size={18} />
                                    <span>{weatherError}</span>
                                </div>
                            ) : (
                                <div className="grid-3">
                                    {/* Temperature Card */}
                                    <div className="glass-card" style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        justifyContent: 'space-between'
                                    }}>
                                        <div>
                                            <div style={{
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'flex-start',
                                                marginBottom: '0.75rem'
                                            }}>
                                                <div>
                                                    <div style={{
                                                        fontFamily: 'var(--font-heading)',
                                                        fontWeight: 700,
                                                        fontSize: '1.25rem',
                                                        color: 'var(--text-primary)'
                                                    }}>
                                                        Temperature
                                                    </div>
                                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                                        Ambient Temperature
                                                    </div>
                                                </div>

                                                <div style={{
                                                    width: '40px',
                                                    height: '40px',
                                                    borderRadius: '10px',
                                                    background: 'rgba(248, 113, 113, 0.15)',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center'
                                                }}>
                                                    <Thermometer size={22} color="#f87171" />
                                                </div>
                                            </div>

                                            <div style={{
                                                display: 'flex',
                                                alignItems: 'baseline',
                                                gap: '0.35rem',
                                                margin: '0.75rem 0'
                                            }}>
                                                <span style={{
                                                    fontFamily: 'var(--font-heading)',
                                                    fontSize: '2.5rem',
                                                    fontWeight: 800,
                                                    lineHeight: 1,
                                                    color: 'var(--text-primary)'
                                                }}>
                                                    {weather?.temperature !== null && weather?.temperature !== undefined
                                                        ? Number(weather.temperature).toFixed(1)
                                                        : 'N/A'}
                                                </span>
                                                <span style={{
                                                    fontSize: '1.1rem',
                                                    fontWeight: 600,
                                                    color: 'var(--text-secondary)'
                                                }}>
                                                    °C
                                                </span>
                                            </div>
                                        </div>

                                        <div style={{
                                            fontSize: '0.75rem',
                                            color: 'var(--text-muted)',
                                            marginTop: '0.5rem',
                                            paddingTop: '0.6rem',
                                            borderTop: '1px solid var(--border-subtle)'
                                        }}>
                                            {weather?.feelsLike !== null && weather?.feelsLike !== undefined
                                                ? `Feels like ${Number(weather.feelsLike).toFixed(1)}°C (Apparent Temp)`
                                                : 'Real-time 2m surface temperature'}
                                        </div>
                                    </div>

                                    {/* Relative Humidity Card */}
                                    <div className="glass-card" style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        justifyContent: 'space-between'
                                    }}>
                                        <div>
                                            <div style={{
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'flex-start',
                                                marginBottom: '0.75rem'
                                            }}>
                                                <div>
                                                    <div style={{
                                                        fontFamily: 'var(--font-heading)',
                                                        fontWeight: 700,
                                                        fontSize: '1.25rem',
                                                        color: 'var(--text-primary)'
                                                    }}>
                                                        Relative Humidity
                                                    </div>
                                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                                        Atmospheric Moisture
                                                    </div>
                                                </div>

                                                <div style={{
                                                    width: '40px',
                                                    height: '40px',
                                                    borderRadius: '10px',
                                                    background: 'rgba(56, 189, 248, 0.15)',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center'
                                                }}>
                                                    <Droplets size={22} color="#38bdf8" />
                                                </div>
                                            </div>

                                            <div style={{
                                                display: 'flex',
                                                alignItems: 'baseline',
                                                gap: '0.35rem',
                                                margin: '0.75rem 0'
                                            }}>
                                                <span style={{
                                                    fontFamily: 'var(--font-heading)',
                                                    fontSize: '2.5rem',
                                                    fontWeight: 800,
                                                    lineHeight: 1,
                                                    color: 'var(--text-primary)'
                                                }}>
                                                    {weather?.humidity !== null && weather?.humidity !== undefined
                                                        ? Math.round(weather.humidity)
                                                        : 'N/A'}
                                                </span>
                                                <span style={{
                                                    fontSize: '1.1rem',
                                                    fontWeight: 600,
                                                    color: 'var(--text-secondary)'
                                                }}>
                                                    %
                                                </span>
                                            </div>
                                        </div>

                                        <div style={{
                                            fontSize: '0.75rem',
                                            color: 'var(--text-muted)',
                                            marginTop: '0.5rem',
                                            paddingTop: '0.6rem',
                                            borderTop: '1px solid var(--border-subtle)'
                                        }}>
                                            Relative saturation of air moisture
                                        </div>
                                    </div>

                                    {/* Wind Speed Card */}
                                    <div className="glass-card" style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        justifyContent: 'space-between'
                                    }}>
                                        <div>
                                            <div style={{
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'flex-start',
                                                marginBottom: '0.75rem'
                                            }}>
                                                <div>
                                                    <div style={{
                                                        fontFamily: 'var(--font-heading)',
                                                        fontWeight: 700,
                                                        fontSize: '1.25rem',
                                                        color: 'var(--text-primary)'
                                                    }}>
                                                        Wind Speed
                                                    </div>
                                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                                        Surface Wind Velocity
                                                    </div>
                                                </div>

                                                <div style={{
                                                    width: '40px',
                                                    height: '40px',
                                                    borderRadius: '10px',
                                                    background: 'rgba(52, 211, 153, 0.15)',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center'
                                                }}>
                                                    <Wind size={22} color="#34d399" />
                                                </div>
                                            </div>

                                            <div style={{
                                                display: 'flex',
                                                alignItems: 'baseline',
                                                gap: '0.35rem',
                                                margin: '0.75rem 0'
                                            }}>
                                                <span style={{
                                                    fontFamily: 'var(--font-heading)',
                                                    fontSize: '2.5rem',
                                                    fontWeight: 800,
                                                    lineHeight: 1,
                                                    color: 'var(--text-primary)'
                                                }}>
                                                    {weather?.windSpeed !== null && weather?.windSpeed !== undefined
                                                        ? Number(weather.windSpeed).toFixed(1)
                                                        : 'N/A'}
                                                </span>
                                                <span style={{
                                                    fontSize: '1.1rem',
                                                    fontWeight: 600,
                                                    color: 'var(--text-secondary)'
                                                }}>
                                                    km/h
                                                </span>
                                            </div>
                                        </div>

                                        <div style={{
                                            fontSize: '0.75rem',
                                            color: 'var(--text-muted)',
                                            marginTop: '0.5rem',
                                            paddingTop: '0.6rem',
                                            borderTop: '1px solid var(--border-subtle)'
                                        }}>
                                            Horizontal movement of atmospheric air
                                        </div>
                                    </div>
                                </div>
                            )}
                        </section>

                        <section style={{ marginTop: '2rem' }}>
                            <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>
                                Current Pollutants
                            </h2>

                            <div className="grid-3">
                                {[
                                    'pm25',
                                    'pm10',
                                    'no2',
                                    'so2',
                                    'co',
                                    'o3',
                                    'nh3'
                                ].map(key => (
                                    <PollutantCard
                                        key={key}
                                        pollutantKey={key}
                                        value={pollutants[key]}
                                        subIndex={subIndices[key]}
                                    />
                                ))}
                            </div>
                        </section>

                        <div style={{
                            marginTop: '2rem',
                            display: 'flex',
                            justifyContent: 'flex-end'
                        }}>
                            <button
                                className="btn-secondary"
                                onClick={loadData}
                            >
                                <RefreshCw size={16} />
                                Refresh Data
                            </button>
                        </div>
                    </>
                ) : null}

            </div>
        </div>
    );
}