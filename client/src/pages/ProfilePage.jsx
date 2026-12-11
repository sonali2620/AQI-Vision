import React, { useEffect, useState } from 'react';
import {
    User,
    Save,
    RefreshCw,
    CheckCircle2
} from 'lucide-react';

import {
    fetchMe,
    updateProfile
} from '../services/api';

import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
    const { user, logout } = useAuth();

    const [name, setName] = useState('');
    const [preferredCity, setPreferredCity] = useState('Delhi');
    const [alertThreshold, setAlertThreshold] = useState(200);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const loadProfile = async () => {
        setLoading(true);

        try {
            const response = await fetchMe();
            const profile = response?.user;

            if (profile) {
                setName(profile.name || '');

                setPreferredCity(
                    profile.preferredLocation?.name || 'Delhi'
                );

                setAlertThreshold(
                    profile.alertThreshold ?? 200
                );
            }
        } catch (err) {
            setError(
                err?.response?.data?.error ||
                err?.message ||
                'Unable to load profile.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadProfile();
    }, []);

    const handleSubmit = async event => {
        event.preventDefault();

        setSaving(true);
        setMessage('');
        setError('');

        try {
            await updateProfile({
                name,
                preferredCity,
                alertThreshold: Number(alertThreshold)
            });

            setMessage('Profile updated successfully.');
        } catch (err) {
            setError(
                err?.response?.data?.error ||
                err?.message ||
                'Unable to update profile.'
            );
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="page-wrapper">
            <div className="container">

                <div style={{ marginBottom: '2rem' }}>
                    <div className="badge badge-satisfactory">
                        <User size={14} />
                        Account
                    </div>

                    <h1 style={{
                        fontSize: '2.3rem',
                        marginTop: '0.6rem'
                    }}>
                        Profile
                    </h1>

                    <p style={{ color: 'var(--text-secondary)' }}>
                        Manage your AQI Vision account and monitoring preferences.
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
                        Loading profile...
                    </div>
                ) : (
                    <div className="grid-2">

                        <div className="glass-card">

                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.8rem',
                                marginBottom: '1.5rem'
                            }}>
                                <div style={{
                                    width: '48px',
                                    height: '48px',
                                    borderRadius: '50%',
                                    background: 'var(--brand-gradient)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                }}>
                                    <User size={24} />
                                </div>

                                <div>
                                    <h2 style={{ fontSize: '1.3rem' }}>
                                        {user?.name || name}
                                    </h2>

                                    <div style={{
                                        color: 'var(--text-muted)',
                                        fontSize: '0.8rem'
                                    }}>
                                        {user?.email || 'Account'}
                                    </div>
                                </div>
                            </div>

                            <div style={{
                                padding: '1rem',
                                background: 'rgba(255,255,255,0.03)',
                                borderRadius: '0.75rem'
                            }}>
                                <div style={{
                                    color: 'var(--text-muted)',
                                    fontSize: '0.75rem'
                                }}>
                                    CURRENT ACCOUNT EMAIL
                                </div>

                                <div style={{
                                    marginTop: '0.3rem',
                                    fontWeight: 600
                                }}>
                                    {user?.email || '—'}
                                </div>
                            </div>

                            <button
                                className="btn-secondary"
                                style={{ marginTop: '1rem' }}
                                onClick={logout}
                            >
                                Log Out
                            </button>

                        </div>

                        <div className="glass-card">

                            <h2 style={{
                                fontSize: '1.4rem',
                                marginBottom: '1.2rem'
                            }}>
                                Monitoring Preferences
                            </h2>

                            {message && (
                                <div style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.5rem',
                                    padding: '0.8rem',
                                    borderRadius: '0.6rem',
                                    background: 'rgba(16,185,129,0.1)',
                                    color: '#34d399',
                                    marginBottom: '1rem'
                                }}>
                                    <CheckCircle2 size={17} />
                                    {message}
                                </div>
                            )}

                            {error && (
                                <div style={{
                                    padding: '0.8rem',
                                    borderRadius: '0.6rem',
                                    background: 'rgba(239,68,68,0.1)',
                                    color: '#fca5a5',
                                    marginBottom: '1rem'
                                }}>
                                    {error}
                                </div>
                            )}

                            <form onSubmit={handleSubmit}>

                                <div style={{ marginBottom: '1rem' }}>
                                    <label style={labelStyle}>
                                        Name
                                    </label>

                                    <input
                                        className="form-input"
                                        value={name}
                                        onChange={e => setName(e.target.value)}
                                        required
                                    />
                                </div>

                                <div style={{ marginBottom: '1rem' }}>
                                    <label style={labelStyle}>
                                        Preferred Monitoring City
                                    </label>

                                    <select
                                        className="form-select"
                                        value={preferredCity}
                                        onChange={e =>
                                            setPreferredCity(e.target.value)
                                        }
                                    >
                                        {[
                                            'Delhi',
                                            'Mumbai',
                                            'Bengaluru',
                                            'Chennai',
                                            'Kolkata',
                                            'Hyderabad',
                                            'Pune',
                                            'Ahmedabad',
                                            'Jaipur',
                                            'Lucknow',
                                            'Patna',
                                            'Amritsar',
                                            'Bhopal',
                                            'Chandigarh'
                                        ].map(city => (
                                            <option key={city} value={city}>
                                                {city}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div style={{ marginBottom: '1.2rem' }}>
                                    <label style={labelStyle}>
                                        Pollution Alert Threshold
                                    </label>

                                    <input
                                        type="number"
                                        className="form-input"
                                        min="0"
                                        max="500"
                                        value={alertThreshold}
                                        onChange={e =>
                                            setAlertThreshold(e.target.value)
                                        }
                                    />

                                    <div style={{
                                        color: 'var(--text-muted)',
                                        fontSize: '0.75rem',
                                        marginTop: '0.4rem'
                                    }}>
                                        Alerts can be generated when predicted AQI
                                        reaches this threshold.
                                    </div>
                                </div>

                                <button
                                    className="btn-primary"
                                    type="submit"
                                    disabled={saving}
                                >
                                    <Save size={16} />

                                    {saving
                                        ? 'Saving...'
                                        : 'Save Preferences'}
                                </button>

                            </form>
                        </div>

                    </div>
                )}

            </div>
        </div>
    );
}

const labelStyle = {
    display: 'block',
    color: 'var(--text-secondary)',
    fontSize: '0.85rem',
    fontWeight: 600,
    marginBottom: '0.4rem'
};