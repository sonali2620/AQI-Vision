import React, { useEffect, useState } from 'react';
import {
    History,
    RefreshCw,
    Database,
    MapPin
} from 'lucide-react';

import { useLocation } from '../context/LocationContext';

import {
    fetchAQIHistory,
    fetchPredictionHistory
} from '../services/api';

export default function HistoryPage() {
    const { selectedCity } = useLocation();

    const [aqiHistory, setAqiHistory] = useState([]);
    const [predictionHistory, setPredictionHistory] = useState([]);

    const [source, setSource] = useState('');
    const [historyCity, setHistoryCity] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const loadHistory = async () => {
        setLoading(true);
        setError('');

        try {
            const [aqiResponse, predictionResponse] =
                await Promise.all([
                    fetchAQIHistory({
                        city: selectedCity,
                        limit: 30
                    }),
                    fetchPredictionHistory({
                        limit: 20
                    })
                ]);

            setAqiHistory(aqiResponse?.records || []);
            setPredictionHistory(
                predictionResponse?.predictions || []
            );

            setSource(aqiResponse?.source || '');
            setHistoryCity(aqiResponse?.city || selectedCity || '');
        } catch (err) {
            console.error('[HistoryPage] Failed to load history:', err);

            setError(
                err?.response?.data?.error ||
                err?.message ||
                'Unable to load historical data.'
            );

            setAqiHistory([]);
            setPredictionHistory([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadHistory();
    }, [selectedCity]);

    /*
     * Supports both backend formats:
     *
     * Kaggle:
     * {
     *   date,
     *   aqi,
     *   aqi_bucket,
     *   city,
     *   pm25,
     *   pm10,
     *   ...
     * }
     *
     * MongoDB:
     * {
     *   timestamp,
     *   aqi,
     *   category,
     *   dominantPollutant,
     *   source,
     *   location: { city }
     * }
     */

    const getRecordDate = (record) => {
        if (record?.date) {
            return new Date(record.date).toLocaleDateString();
        }

        if (record?.timestamp) {
            return new Date(record.timestamp).toLocaleString();
        }

        return '—';
    };

    const getRecordCategory = (record) => {
        return (
            record?.aqi_bucket ||
            record?.category ||
            '—'
        );
    };

    const getRecordCity = (record) => {
        return (
            record?.city ||
            record?.location?.city ||
            historyCity ||
            selectedCity ||
            '—'
        );
    };

    const getRecordSource = (record) => {
        return (
            record?.source ||
            source ||
            '—'
        );
    };

    const getAQI = (record) => {
        if (
            record?.aqi !== undefined &&
            record?.aqi !== null
        ) {
            return Math.round(Number(record.aqi));
        }

        return '—';
    };

    const getDominantPollutant = (record) => {
        /*
         * MongoDB live records may already contain
         * dominantPollutant.
         *
         * The Kaggle historical response does not contain
         * dominantPollutant, so we calculate it only when
         * pollutant values are available.
         */

        if (record?.dominantPollutant) {
            return record.dominantPollutant;
        }

        const pollutants = {
            'PM2.5': Number(record?.pm25),
            'PM10': Number(record?.pm10),
            'NO': Number(record?.no),
            'NO2': Number(record?.no2),
            'NOx': Number(record?.nox),
            'NH3': Number(record?.nh3),
            'CO': Number(record?.co),
            'SO2': Number(record?.so2),
            'O3': Number(record?.o3)
        };

        const validPollutants = Object.entries(pollutants)
            .filter(([, value]) => Number.isFinite(value));

        if (!validPollutants.length) {
            return 'Not available';
        }

        /*
         * This is a simple concentration-based indicator.
         * It is NOT the official AQI sub-index calculation.
         *
         * Therefore we label it "Highest concentration"
         * instead of claiming it is the official dominant
         * pollutant.
         */

        const highest = validPollutants.reduce(
            (max, current) =>
                current[1] > max[1] ? current : max
        );

        return `${highest[0]} (highest concentration)`;
    };

    return (
        <div className="page-wrapper">
            <div className="container">

                {/* ================= HEADER ================= */}

                <div style={{ marginBottom: '2rem' }}>

                    <div className="badge badge-satisfactory">
                        <History size={14} />
                        Historical Analysis
                    </div>

                    <h1
                        style={{
                            fontSize: '2.3rem',
                            marginTop: '0.6rem'
                        }}
                    >
                        AQI History
                    </h1>

                    <p
                        style={{
                            color: 'var(--text-secondary)'
                        }}
                    >
                        Historical AQI observations and saved AI
                        predictions.
                    </p>
                </div>

                {/* ================= LOADING ================= */}

                {loading ? (

                    <div
                        className="glass-card"
                        style={{
                            textAlign: 'center',
                            padding: '4rem'
                        }}
                    >
                        <RefreshCw
                            size={32}
                            className="animate-spin"
                            style={{
                                margin: '0 auto 1rem'
                            }}
                        />

                        Loading historical data...
                    </div>

                ) : (

                    <>

                        {/* ================= ERROR ================= */}

                        {error && (
                            <div
                                className="glass-card"
                                style={{
                                    marginBottom: '1.5rem',
                                    border: '1px solid rgba(248,113,113,0.4)',
                                    color: '#fca5a5'
                                }}
                            >
                                <strong>
                                    Unable to load history
                                </strong>

                                <p
                                    style={{
                                        marginTop: '0.5rem'
                                    }}
                                >
                                    {error}
                                </p>
                            </div>
                        )}

                        {/* ================= DATA SOURCE ================= */}

                        <div
                            className="glass-card"
                            style={{
                                marginBottom: '1.5rem',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.7rem'
                            }}
                        >
                            <Database
                                size={20}
                                color="#38bdf8"
                            />

                            <div>
                                <strong>
                                    Data Source
                                </strong>

                                <div
                                    style={{
                                        color: 'var(--text-muted)',
                                        fontSize: '0.8rem',
                                        marginTop: '0.2rem'
                                    }}
                                >
                                    {source ||
                                        'Historical AQI records'}
                                </div>
                            </div>
                        </div>

                        {/* ================= CITY INFORMATION ================= */}

                        <div
                            className="glass-card"
                            style={{
                                marginBottom: '1.5rem',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.7rem'
                            }}
                        >
                            <MapPin
                                size={20}
                                color="#38bdf8"
                            />

                            <div>
                                <strong>
                                    Requested Location
                                </strong>

                                <div
                                    style={{
                                        color: 'var(--text-muted)',
                                        fontSize: '0.8rem',
                                        marginTop: '0.2rem'
                                    }}
                                >
                                    {selectedCity || 'Unknown'}
                                </div>
                            </div>
                        </div>

                        {/* =====================================================
                            AQI HISTORY
                        ===================================================== */}

                        <section>

                            <h2
                                style={{
                                    fontSize: '1.4rem',
                                    marginBottom: '1rem'
                                }}
                            >
                                AQI Records —{' '}
                                {selectedCity || 'Selected City'}
                            </h2>

                            {aqiHistory.length ? (

                                <div
                                    className="glass-card"
                                    style={{
                                        overflowX: 'auto',
                                        padding: 0
                                    }}
                                >

                                    <table
                                        style={{
                                            width: '100%',
                                            borderCollapse: 'collapse',
                                            minWidth: '850px'
                                        }}
                                    >

                                        <thead>
                                            <tr>
                                                <th style={thStyle}>
                                                    Date
                                                </th>

                                                <th style={thStyle}>
                                                    City
                                                </th>

                                                <th style={thStyle}>
                                                    AQI
                                                </th>

                                                <th style={thStyle}>
                                                    Category
                                                </th>

                                                <th style={thStyle}>
                                                    Pollutant
                                                </th>

                                                <th style={thStyle}>
                                                    Source
                                                </th>
                                            </tr>
                                        </thead>

                                        <tbody>

                                            {aqiHistory.map(
                                                (record, index) => (

                                                    <tr
                                                        key={
                                                            record?._id ||
                                                            `${record?.city || 'record'}-${record?.date || record?.timestamp || index}-${index}`
                                                        }
                                                    >

                                                        {/* DATE */}

                                                        <td style={tdStyle}>
                                                            {getRecordDate(
                                                                record
                                                            )}
                                                        </td>

                                                        {/* CITY */}

                                                        <td style={tdStyle}>
                                                            {getRecordCity(
                                                                record
                                                            )}
                                                        </td>

                                                        {/* AQI */}

                                                        <td
                                                            style={{
                                                                ...tdStyle,
                                                                fontWeight: 800
                                                            }}
                                                        >
                                                            {getAQI(
                                                                record
                                                            )}
                                                        </td>

                                                        {/* CATEGORY */}

                                                        <td style={tdStyle}>

                                                            <span
                                                                style={{
                                                                    display:
                                                                        'inline-block',
                                                                    padding:
                                                                        '0.25rem 0.6rem',
                                                                    borderRadius:
                                                                        '999px',
                                                                    fontSize:
                                                                        '0.75rem',
                                                                    background:
                                                                        'rgba(56,189,248,0.1)'
                                                                }}
                                                            >
                                                                {getRecordCategory(
                                                                    record
                                                                )}
                                                            </span>

                                                        </td>

                                                        {/* DOMINANT / HIGHEST POLLUTANT */}

                                                        <td style={tdStyle}>
                                                            {getDominantPollutant(
                                                                record
                                                            )}
                                                        </td>

                                                        {/* SOURCE */}

                                                        <td style={tdStyle}>
                                                            {getRecordSource(
                                                                record
                                                            )}
                                                        </td>

                                                    </tr>
                                                )
                                            )}

                                        </tbody>

                                    </table>

                                </div>

                            ) : (

                                <div className="glass-card">

                                    <p
                                        style={{
                                            color:
                                                'var(--text-muted)'
                                        }}
                                    >
                                        No AQI history is currently
                                        available for this city.
                                    </p>

                                </div>

                            )}

                        </section>

                        {/* =====================================================
                            PREDICTION HISTORY
                        ===================================================== */}

                        <section
                            style={{
                                marginTop: '2rem'
                            }}
                        >

                            <h2
                                style={{
                                    fontSize: '1.4rem',
                                    marginBottom: '1rem'
                                }}
                            >
                                Prediction History
                            </h2>

                            {predictionHistory.length ? (

                                <div
                                    className="glass-card"
                                    style={{
                                        overflowX: 'auto',
                                        padding: 0
                                    }}
                                >

                                    <table
                                        style={{
                                            width: '100%',
                                            borderCollapse:
                                                'collapse',
                                            minWidth: '800px'
                                        }}
                                    >

                                        <thead>

                                            <tr>

                                                <th style={thStyle}>
                                                    Date
                                                </th>

                                                <th style={thStyle}>
                                                    City
                                                </th>

                                                <th style={thStyle}>
                                                    Predicted AQI
                                                </th>

                                                <th style={thStyle}>
                                                    Category
                                                </th>

                                                <th style={thStyle}>
                                                    Model
                                                </th>

                                            </tr>

                                        </thead>

                                        <tbody>

                                            {predictionHistory.map(
                                                (item, index) => (

                                                    <tr
                                                        key={
                                                            item?._id ||
                                                            item?.predictionId ||
                                                            index
                                                        }
                                                    >

                                                        <td style={tdStyle}>
                                                            {item?.timestamp
                                                                ? new Date(
                                                                    item.timestamp
                                                                ).toLocaleString()
                                                                : '—'}
                                                        </td>

                                                        <td style={tdStyle}>
                                                            {item?.location
                                                                ?.city ||
                                                                '—'}
                                                        </td>

                                                        <td
                                                            style={{
                                                                ...tdStyle,
                                                                fontWeight: 800
                                                            }}
                                                        >
                                                            {item
                                                                ?.predictedAQI !==
                                                            undefined
                                                                ? Math.round(
                                                                    Number(
                                                                        item.predictedAQI
                                                                    )
                                                                )
                                                                : '—'}
                                                        </td>

                                                        <td style={tdStyle}>
                                                            {item
                                                                ?.predictedCategory ||
                                                                '—'}
                                                        </td>

                                                        <td style={tdStyle}>
                                                            {item?.modelName ||
                                                                '—'}
                                                        </td>

                                                    </tr>

                                                )
                                            )}

                                        </tbody>

                                    </table>

                                </div>

                            ) : (

                                <div className="glass-card">

                                    <p
                                        style={{
                                            color:
                                                'var(--text-muted)'
                                        }}
                                    >
                                        No saved predictions are
                                        available yet.
                                    </p>

                                </div>

                            )}

                        </section>

                        {/* ================= REFRESH ================= */}

                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'flex-end',
                                marginTop: '1.5rem'
                            }}
                        >

                            <button
                                className="btn-secondary"
                                onClick={loadHistory}
                                disabled={loading}
                            >

                                <RefreshCw size={16} />

                                Refresh History

                            </button>

                        </div>

                    </>
                )}

            </div>
        </div>
    );
}


/* ============================================================
   TABLE STYLES
============================================================ */

const thStyle = {
    textAlign: 'left',
    padding: '1rem',
    borderBottom:
        '1px solid var(--border-subtle)',
    color: 'var(--text-muted)',
    fontSize: '0.75rem',
    textTransform: 'uppercase'
};

const tdStyle = {
    padding: '0.9rem 1rem',
    borderBottom:
        '1px solid var(--border-subtle)',
    fontSize: '0.85rem'
};