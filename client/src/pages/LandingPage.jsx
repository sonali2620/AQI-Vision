import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Wind, 
  BrainCircuit, 
  HeartPulse, 
  ShieldCheck, 
  ArrowRight, 
  Activity, 
  Database, 
  CloudSun, 
  Sparkles,
  CheckCircle2,
  TrendingUp
} from 'lucide-react';
import { fetchLiveAQI } from '../services/api';
import { getAQICategoryDetails } from '../utils/aqiStandards';

export default function LandingPage() {
  const [quickCity, setQuickCity] = useState('Delhi');
  const [quickAQI, setQuickAQI] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadQuick() {
      setLoading(true);
      try {
        const res = await fetchLiveAQI({ city: quickCity });
        if (res && res.data) setQuickAQI(res.data);
      } catch (err) {
        console.warn('Quick fetch error', err);
      } finally {
        setLoading(false);
      }
    }
    loadQuick();
  }, [quickCity]);

  const catDetails = quickAQI ? getAQICategoryDetails(quickAQI.aqi) : null;

  return (
    <div>
      {/* Hero Section */}
      <section style={{
        padding: '5rem 0 4rem',
        position: 'relative',
        overflow: 'hidden',
        textAlign: 'center'
      }}>
        <div className="container" style={{ position: 'relative', zIndex: 1, maxWidth: '960px' }}>
          <h1 style={{
            fontFamily: 'var(--font-heading)',
            fontSize: 'clamp(2.5rem, 5vw, 4.25rem)',
            fontWeight: 800,
            lineHeight: 1.15,
            letterSpacing: '-0.03em',
            marginBottom: '1.5rem',
            background: 'linear-gradient(to right, #ffffff 30%, #38bdf8 70%, #818cf8 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            Air Quality Index Prediction Using Explainable AI
          </h1>

          <p style={{
            fontSize: 'clamp(1.05rem, 2vw, 1.25rem)',
            color: 'var(--text-secondary)',
            lineHeight: 1.7,
            maxWidth: '780px',
            margin: '0 auto 2.5rem'
          }}>
            A multimodal environmental intelligence platform that unifies historical Kaggle datasets, live atmospheric APIs, deep learning (LSTM) forecasting, and mathematically exact SHAP explainability.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '1rem', marginBottom: '3.5rem' }}>
            <Link to="/dashboard" className="btn-primary" style={{ padding: '0.9rem 2rem', fontSize: '1.05rem' }}>
              <span>Launch Live Dashboard</span>
              <ArrowRight size={18} />
            </Link>
            <Link to="/prediction" className="btn-secondary" style={{ padding: '0.9rem 2rem', fontSize: '1.05rem' }}>
              <BrainCircuit size={18} color="#38bdf8" />
              <span>Test AI Forecast & SHAP</span>
            </Link>
          </div>

          {/* Quick Real-Time Lookahead Card */}
          <div className="glass-card" style={{ maxWidth: '640px', margin: '0 auto', textAlign: 'left', padding: '1.5rem 2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Activity size={18} color="#10b981" />
                <span style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>Live Environmental Pulse</span>
              </div>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                {['Delhi', 'Mumbai', 'Bengaluru'].map(c => (
                  <button
                    key={c}
                    onClick={() => setQuickCity(c)}
                    style={{
                      background: quickCity === c ? 'rgba(56, 189, 248, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                      border: `1px solid ${quickCity === c ? '#38bdf8' : 'var(--border-subtle)'}`,
                      color: quickCity === c ? '#38bdf8' : 'var(--text-secondary)',
                      padding: '0.25rem 0.6rem',
                      borderRadius: '6px',
                      fontSize: '0.75rem',
                      cursor: 'pointer',
                      fontWeight: 600
                    }}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div style={{ padding: '1rem 0', color: 'var(--text-muted)', textAlign: 'center' }}>
                Fetching real-time atmospheric stream...
              </div>
            ) : quickAQI && catDetails ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
                    <span style={{ fontFamily: 'var(--font-heading)', fontSize: '2.75rem', fontWeight: 800, color: catDetails.color }}>
                      {Math.round(quickAQI.aqi)}
                    </span>
                    <span className={`badge ${catDetails.bgClass}`}>
                      {quickAQI.category}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Primary Pollutant: <strong style={{ color: 'var(--text-primary)' }}>{quickAQI.dominantPollutant}</strong> • City: {quickCity}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '1.25rem', fontSize: '0.85rem' }}>
                  <div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>PM2.5</div>
                    <div style={{ fontWeight: 700 }}>{quickAQI.pollutants?.pm25?.toFixed(1)} µg/m³</div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>PM10</div>
                    <div style={{ fontWeight: 700 }}>{quickAQI.pollutants?.pm10?.toFixed(1)} µg/m³</div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>NO2</div>
                    <div style={{ fontWeight: 700 }}>{quickAQI.pollutants?.no2?.toFixed(1)} µg/m³</div>
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                Live data temporarily unavailable for {quickCity}.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Project Synopsis Architecture Section */}
      <section style={{ padding: '4rem 0', background: 'rgba(17, 24, 39, 0.4)', borderTop: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 3rem' }}>
            <h2 style={{ fontSize: '2.25rem', marginBottom: '0.75rem' }}>
              How AQI Vision Works
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1rem' }}>
            Monitor air quality, predict future AQI levels, understand pollutant contributions, and receive actionable health recommendations.
            </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '1rem',
            position: 'relative'
          }}>
            {[
              { step: '01', title: 'Multimodal Data', desc: 'Kaggle CPCB 2015-2020 + Live Open-Meteo & Weather APIs', icon: Database, color: '#38bdf8' },
              { step: '02', title: 'Preprocessing', desc: 'Winsorized outlier treatment, time lags & Indian seasonality', icon: Wind, color: '#34d399' },
              { step: '03', title: 'Deep Learning', desc: 'PyTorch stacked LSTM network & XGBoost comparative model', icon: BrainCircuit, color: '#f59e0b' },
              { step: '04', title: 'Forecasting', desc: 'Multi-horizon 24-hour ahead sequential AQI trajectory', icon: TrendingUp, color: '#ec4899' },
              { step: '05', title: 'Explainable AI', desc: 'Exact TreeSHAP attributions decomposing each pollutant driver', icon: Sparkles, color: '#a855f7' },
              { step: '06', title: 'Health Advisories', desc: 'Demographic risk assessment & preventative early alerts', icon: HeartPulse, color: '#ef4444' }
            ].map((s, idx) => {
              const Icon = s.icon;
              return (
                <div key={idx} className="glass-card" style={{ padding: '1.5rem', position: 'relative' }}>
                  <div style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    background: `${s.color}20`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: s.color,
                    marginBottom: '1rem'
                  }}>
                    <Icon size={18} />
                  </div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: s.color, marginBottom: '0.25rem' }}>
                    STAGE {s.step}
                  </div>
                  <h4 style={{ fontSize: '1.05rem', marginBottom: '0.4rem', color: 'var(--text-primary)' }}>
                    {s.title}
                  </h4>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                    {s.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Model Performance & Metrics */}
      <section style={{ padding: '4.5rem 0' }}>
        <div className="container">
          <div className="glass-card-elevated">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2rem', alignItems: 'center' }}>
              <div>
                <span className="badge badge-satisfactory" style={{ marginBottom: '0.75rem' }}>Academic Validation</span>
                <h3 style={{ fontSize: '1.85rem', marginBottom: '1rem' }}>
                  Model Evaluation on 2020 Test Set
                </h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '1.5rem' }}>
                  Trained on 20,699 chronological daily records across 22 Indian cities without data leakage. Evaluated with exact calculated metrics across algorithms.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}>
                    <CheckCircle2 size={18} color="#34d399" />
                    <span><strong>XGBoost Model:</strong> R² = 0.9469 | MAE = 9.48 AQI Points</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}>
                    <CheckCircle2 size={18} color="#34d399" />
                    <span><strong>Random Forest Model:</strong> R² = 0.9419 | MAE = 9.80 AQI Points</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}>
                    <CheckCircle2 size={18} color="#34d399" />
                    <span><strong>PyTorch LSTM:</strong> R² = 0.9279 | MAE = 11.68 AQI Points</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 155px), 1fr))', gap: '1rem' }}>
                <div className="glass-card" style={{ textAlign: 'center', padding: '1.35rem' }}>
                  <div style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(1.65rem, 3.5vw, 2.5rem)', fontWeight: 800, color: '#38bdf8' }}>0.947</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>R² Coefficient</div>
                </div>
                <div className="glass-card" style={{ textAlign: 'center', padding: '1.35rem' }}>
                  <div style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(1.65rem, 3.5vw, 2.5rem)', fontWeight: 800, color: '#10b981' }}>9.48</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Mean Abs Error</div>
                </div>
                <div className="glass-card" style={{ textAlign: 'center', padding: '1.35rem' }}>
                  <div style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(1.65rem, 3.5vw, 2.5rem)', fontWeight: 800, color: '#f59e0b' }}>20,699</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Dataset Records</div>
                </div>
                <div className="glass-card" style={{ textAlign: 'center', padding: '1.35rem' }}>
                  <div style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(1.65rem, 3.5vw, 2.5rem)', fontWeight: 800, color: '#a855f7' }}>TreeSHAP</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Explainability Engine</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
