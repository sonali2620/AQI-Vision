import React from 'react';
import {
    Wind,
    Activity,
    HeartPulse,
    BrainCircuit,
    Database,
    ShieldCheck
} from 'lucide-react';

export default function Footer() {
    return (
        <footer
            style={{
                marginTop: '4rem',
                borderTop: '1px solid var(--border-subtle)',
                background: 'rgba(8, 18, 35, 0.95)'
            }}
        >
            <div
                className="container"
                style={{
                    paddingTop: '3.5rem',
                    paddingBottom: '2rem'
                }}
            >
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns:
                            'repeat(auto-fit, minmax(220px, 1fr))',
                        gap: '3rem'
                    }}
                >

                    {/* ================= AQI VISION ================= */}

                    <div>
                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.7rem',
                                marginBottom: '1rem'
                            }}
                        >
                            <div
                                style={{
                                    width: '40px',
                                    height: '40px',
                                    borderRadius: '10px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    background:
                                        'linear-gradient(135deg, #38bdf8, #6366f1)'
                                }}
                            >
                                <Wind
                                    size={22}
                                    color="white"
                                />
                            </div>

                            <h2
                                style={{
                                    margin: 0,
                                    fontSize: '1.4rem'
                                }}
                            >
                                AQI Vision
                            </h2>
                        </div>

                        <p
                            style={{
                                color: 'var(--text-secondary)',
                                lineHeight: 1.7,
                                margin: 0,
                                maxWidth: '320px'
                            }}
                        >
                            Multimodal Air Quality Index Prediction
                            and Health Awareness System utilizing
                            Explainable Artificial Intelligence (SHAP)
                            and Machine Learning.
                        </p>
                    </div>


                    {/* ================= SYSTEM MODULES ================= */}

                    <div>
                        <h3
                            style={{
                                marginBottom: '1.2rem',
                                fontSize: '1.1rem'
                            }}
                        >
                            System Modules
                        </h3>

                        <div
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '0.9rem'
                            }}
                        >
                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.6rem',
                                    color: 'var(--text-secondary)'
                                }}
                            >
                                <Activity size={17} />
                                Real-Time AQI Monitoring
                            </div>

                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.6rem',
                                    color: 'var(--text-secondary)'
                                }}
                            >
                                <Activity size={17} />
                                AQI Prediction
                            </div>

                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.6rem',
                                    color: 'var(--text-secondary)'
                                }}
                            >
                                <BrainCircuit size={17} />
                                SHAP Explainable AI
                            </div>

                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.6rem',
                                    color: 'var(--text-secondary)'
                                }}
                            >
                                <Activity size={17} />
                                Pollutant Analysis
                            </div>

                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.6rem',
                                    color: 'var(--text-secondary)'
                                }}
                            >
                                <HeartPulse size={17} />
                                Health Awareness
                            </div>
                        </div>
                    </div>


                    {/* ================= QUICK RESOURCES ================= */}

                    <div>
                        <h3
                            style={{
                                marginBottom: '1.2rem',
                                fontSize: '1.1rem'
                            }}
                        >
                            Quick Resources
                        </h3>

                        <div
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '0.9rem'
                            }}
                        >
                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.6rem',
                                    color: 'var(--text-secondary)'
                                }}
                            >
                                <Activity size={17} />
                                AQI Categories
                            </div>

                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.6rem',
                                    color: 'var(--text-secondary)'
                                }}
                            >
                                <Wind size={17} />
                                Pollutant Guide
                            </div>

                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.6rem',
                                    color: 'var(--text-secondary)'
                                }}
                            >
                                <HeartPulse size={17} />
                                Health Precautions
                            </div>

                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.6rem',
                                    color: 'var(--text-secondary)'
                                }}
                            >
                                <BrainCircuit size={17} />
                                Explainable AI
                            </div>

                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.6rem',
                                    color: 'var(--text-secondary)'
                                }}
                            >
                                <Database size={17} />
                                Data Sources
                            </div>
                        </div>
                    </div>


                    {/* ================= MULTIMODAL PROJECT ================= */}

                    <div>
                        <h3
                            style={{
                                marginBottom: '1.2rem',
                                fontSize: '1.1rem'
                            }}
                        >
                            Multimodal Project
                        </h3>

                        <div
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '1rem'
                            }}
                        >
                            <div
                                style={{
                                    display: 'flex',
                                    gap: '0.7rem',
                                    color: 'var(--text-secondary)',
                                    lineHeight: 1.5
                                }}
                            >
                                <Database
                                    size={18}
                                    style={{
                                        flexShrink: 0
                                    }}
                                />

                                <span>
                                    Historical AQI Dataset
                                </span>
                            </div>

                            <div
                                style={{
                                    display: 'flex',
                                    gap: '0.7rem',
                                    color: 'var(--text-secondary)',
                                    lineHeight: 1.5
                                }}
                            >
                                <Wind
                                    size={18}
                                    style={{
                                        flexShrink: 0
                                    }}
                                />

                                <span>
                                    Real-Time AQI & Weather APIs
                                </span>
                            </div>

                            <div
                                style={{
                                    display: 'flex',
                                    gap: '0.7rem',
                                    color: 'var(--text-secondary)',
                                    lineHeight: 1.5
                                }}
                            >
                                <BrainCircuit
                                    size={18}
                                    style={{
                                        flexShrink: 0
                                    }}
                                />

                                <span>
                                    XGBoost & Explainable AI
                                </span>
                            </div>

                            <div
                                style={{
                                    display: 'flex',
                                    gap: '0.7rem',
                                    color: 'var(--text-secondary)',
                                    lineHeight: 1.5
                                }}
                            >
                                <ShieldCheck
                                    size={18}
                                    style={{
                                        flexShrink: 0
                                    }}
                                />

                                <span>
                                    Future-Ready Sensor Integration
                                </span>
                            </div>
                        </div>
                    </div>

                </div>


                {/* ================= BOTTOM ================= */}

                <div
                    style={{
                        marginTop: '3rem',
                        paddingTop: '1.5rem',
                        borderTop:
                            '1px solid var(--border-subtle)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '1rem',
                        flexWrap: 'wrap'
                    }}
                >
                    <p
                        style={{
                            margin: 0,
                            color: 'var(--text-muted)',
                            fontSize: '0.85rem'
                        }}
                    >
                        © 2025–2026 AQI Vision Project. All rights
                        reserved.
                    </p>

                    <p
                        style={{
                            margin: 0,
                            color: 'var(--text-muted)',
                            fontSize: '0.85rem'
                        }}
                    >
                        Built for Environmental Awareness 🌍
                    </p>
                </div>

            </div>
        </footer>
    );
}