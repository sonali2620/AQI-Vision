import React, { useEffect, useState } from 'react';
import {
    RefreshCw,
    BarChart3
} from 'lucide-react';

import LocationBar from '../components/LocationBar';
import PollutantCard from '../components/PollutantCard';

import { useLocation } from '../context/LocationContext';
import { fetchLiveAQI } from '../services/api';

export default function PollutantsPage() {
    const { selectedCity, coordinates } = useLocation();

    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    const loadData = async () => {
        setLoading(true);
        setData(null);

        try {
            const params = {
                city: selectedCity
            };

            if (coordinates?.lat !== undefined && coordinates?.lng !== undefined) {
                params.lat = coordinates.lat;
                params.lng = coordinates.lng;
            }

            const response = await fetchLiveAQI(params);

            setData(response?.data || null);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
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
                        <BarChart3 size={14} />
                        Pollutant Analysis
                    </div>

                    <h1 style={{
                        fontSize: '2.3rem',
                        marginTop: '0.6rem'
                    }}>
                        Pollutant Analysis
                    </h1>

                    <p style={{ color: 'var(--text-secondary)' }}>
                        Detailed view of the pollutants contributing to the current air-quality conditions.
                    </p>
                </div>

                <LocationBar />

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
                        Loading pollutant measurements...
                    </div>
                ) : (
                    <>
                        <div className="glass-card" style={{
                            marginBottom: '1.5rem'
                        }}>
                            <div style={{
                                color: 'var(--text-muted)',
                                fontSize: '0.75rem'
                            }}>
                                DOMINANT POLLUTANT
                            </div>

                            <div style={{
                                fontSize: '1.6rem',
                                fontWeight: 800,
                                marginTop: '0.3rem'
                            }}>
                                {data?.dominantPollutant || 'Not available'}
                            </div>

                            <p style={{
                                color: 'var(--text-muted)',
                                marginTop: '0.3rem'
                            }}>
                                Source: {data?.source || 'AQI API'}
                            </p>
                        </div>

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

                        <div style={{
                            marginTop: '1.5rem',
                            display: 'flex',
                            justifyContent: 'flex-end'
                        }}>
                            <button
                                className="btn-secondary"
                                onClick={loadData}
                            >
                                <RefreshCw size={16} />
                                Refresh
                            </button>
                        </div>
                    </>
                )}

            </div>
        </div>
    );
}